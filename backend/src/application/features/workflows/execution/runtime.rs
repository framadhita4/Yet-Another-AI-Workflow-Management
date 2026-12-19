use std::collections::{HashMap, HashSet, VecDeque};
use std::sync::Arc;
use std::time::Duration;

use futures::{Stream, StreamExt};
use serde_json::{json, Map, Value};

use crate::application::errors::app_error::AppError;
use crate::application::features::workflows::dto::execution_dto::ExecutionEventPayload;
use crate::application::ports::services::llm_service::{ChatMessage, LlmOptions, LlmService};

use super::graph::output_port;
use super::logic::{execute_condition, execute_loop};
use super::{display, invalid, ExecutionPlan, Variables};
use crate::application::ports::services::sandbox_service::ScriptLanguage;
use crate::infrastructure::services::sandbox::execute_sandboxed_script;

impl ExecutionPlan {
    pub fn stream(
        self,
        llm: Arc<dyn LlmService>,
    ) -> impl Stream<Item = ExecutionEventPayload> + Send {
        futures::stream::unfold(Execution::new(self, llm), |mut execution| async move {
            let event = execution.next_event().await?;
            Some((event, execution))
        })
    }
}

struct Execution {
    plan: ExecutionPlan,
    llm: Arc<dyn LlmService>,
    outputs: HashMap<String, Map<String, Value>>,
    skipped: HashSet<String>,
    pending: VecDeque<ExecutionEventPayload>,
    index: usize,
    step: u64,
    running: bool,
    finished: bool,
}

impl Execution {
    fn new(plan: ExecutionPlan, llm: Arc<dyn LlmService>) -> Self {
        let mut execution = Self {
            plan,
            llm,
            outputs: HashMap::new(),
            skipped: HashSet::new(),
            pending: VecDeque::new(),
            index: 0,
            step: 0,
            running: false,
            finished: false,
        };
        execution.enqueue(
            "Started",
            None,
            Some("Workflow execution started".into()),
            None,
            None,
        );
        execution
    }

    fn enqueue(
        &mut self,
        kind: &str,
        id: Option<String>,
        message: Option<String>,
        inputs: Option<Map<String, Value>>,
        outputs: Option<Map<String, Value>>,
    ) {
        self.pending.push_back(ExecutionEventPayload {
            step: self.step,
            event_type: kind.into(),
            worker_id: id,
            message,
            inputs,
            outputs,
        });
        self.step += 1;
    }

    fn get_node_inputs(&self, id: &str) -> Map<String, Value> {
        let node = match self.plan.nodes.get(id) {
            Some(n) => n,
            None => return Map::new(),
        };
        let mut inputs = Map::new();
        let request = &self.plan.request;

        if node.data.kind == "manual_trigger" {
            inputs.extend(request.inputs.clone());
        } else if node.data.kind == "chat_trigger" {
            if let Some(msg) = &request.chat_message {
                inputs.insert("message".into(), Value::String(msg.clone()));
            }
            if !request.chat_history.is_empty() {
                inputs.insert(
                    "history".into(),
                    serde_json::to_value(&request.chat_history).unwrap_or(Value::Null),
                );
            }
        } else if node.data.kind == "webhook_trigger" {
            if let Some(payload) = &request.webhook_payload {
                inputs.insert("payload".into(), payload.clone());
            }
        }

        for edge in self.plan.edges.iter().filter(|edge| edge.target == id) {
            if let Some(source) = self.plan.nodes.get(&edge.source) {
                if let Some(value) = self
                    .outputs
                    .get(&edge.source)
                    .and_then(|outputs| outputs.get(edge.source_port(source)))
                {
                    inputs.insert(edge.target_port(node).to_owned(), value.clone());
                }
            }
        }

        inputs
    }

    fn scope(&self, id: &str) -> Variables {
        let request = &self.plan.request;
        let mut values = HashMap::from([("inputs".into(), json!(request.inputs))]);
        let mut latest_message = request.chat_message.clone();

        for ancestor in &self.plan.ancestors[id] {
            if let Some(outputs) = self.outputs.get(ancestor) {
                for (port, value) in outputs {
                    values.insert(format!("{ancestor}:{port}"), value.clone());
                    let node = &self.plan.nodes[ancestor];
                    if (node.data.kind == "llm_processor" || node.data.kind == "chat_trigger")
                        && (port == "port_response" || port == "port_message" || port == "port_out")
                    {
                        if let Some(text) = value.as_str() {
                            latest_message = Some(text.to_string());
                        } else if let Some(text) = value.get("message").and_then(Value::as_str) {
                            latest_message = Some(text.to_string());
                        }
                    }
                }
            }
        }

        if request.trigger_type == "chat" || latest_message.is_some() {
            values.insert(
                "chat".into(),
                json!({
                    "message": latest_message.unwrap_or_default(),
                    "history": request.chat_history,
                    "session_id": request.session_id
                }),
            );
        }
        if request.trigger_type == "webhook" {
            values.insert("payload".into(), request.webhook_payload.clone().unwrap());
        }
        Variables(values)
    }

    async fn next_event(&mut self) -> Option<ExecutionEventPayload> {
        if let Some(event) = self.pending.pop_front() {
            return Some(event);
        }
        if self.finished {
            return None;
        }
        if self.index == self.plan.order.len() {
            self.finished = true;
            self.enqueue(
                "Finished",
                None,
                Some("Workflow execution complete".into()),
                None,
                None,
            );
        } else {
            let id = self.plan.order[self.index].clone();
            if !self.running {
                let node_inputs = self.get_node_inputs(&id);
                if self.should_skip(&id) {
                    self.skipped.insert(id.clone());
                    self.enqueue(
                        "WorkerSkipped",
                        Some(id),
                        Some("No active input branch".into()),
                        Some(node_inputs),
                        None,
                    );
                    self.index += 1;
                    return self.pending.pop_front();
                }
                self.running = true;
                self.enqueue("WorkerStarted", Some(id), None, Some(node_inputs), None);
            } else {
                let node_inputs = self.get_node_inputs(&id);
                match self.execute_node(&id).await {
                    Ok((inputs, outputs)) => {
                        let node = &self.plan.nodes[&id];
                        let reply = if ((node.data.kind == "llm_processor"
                            && !self.plan.edges.iter().any(|edge| edge.source == id))
                            || node.data.kind == "response")
                            && self.plan.request.trigger_type == "chat"
                        {
                            outputs.get("port_response").map(display)
                        } else {
                            None
                        };
                        self.outputs.insert(id.clone(), outputs.clone());
                        self.enqueue(
                            "WorkerCompleted",
                            Some(id.clone()),
                            None,
                            Some(inputs),
                            Some(outputs),
                        );
                        if let Some(reply) = reply {
                            self.enqueue("AssistantMessage", Some(id), Some(reply), None, None);
                        }
                        self.index += 1;
                        self.running = false;
                    }
                    Err(error) => {
                        self.finished = true;
                        self.enqueue(
                            "WorkerFailed",
                            Some(id),
                            Some(error.to_string()),
                            Some(node_inputs),
                            None,
                        );
                    }
                }
            }
        }
        self.pending.pop_front()
    }

    fn should_skip(&self, id: &str) -> bool {
        let incoming: Vec<_> = self
            .plan
            .edges
            .iter()
            .filter(|edge| edge.target == id)
            .collect();
        !incoming.is_empty()
            && incoming.iter().all(|edge| {
                self.skipped.contains(&edge.source)
                    || self.outputs.get(&edge.source).is_some_and(|outputs| {
                        let source = &self.plan.nodes[&edge.source];
                        !outputs.contains_key(edge.source_port(source))
                    })
            })
    }

    async fn execute_node(
        &self,
        id: &str,
    ) -> Result<(Map<String, Value>, Map<String, Value>), AppError> {
        let node = &self.plan.nodes[id];
        let scope = self.scope(id);
        let parameters = if node.data.kind.ends_with("_trigger") {
            node.data.parameters.clone()
        } else {
            scope.resolve(&node.data.parameters)?
        };
        let mut inputs = self.get_node_inputs(id);

        if node.data.kind == "condition" {
            let outputs = execute_condition(
                node,
                &parameters,
                inputs.get("port_in").cloned().unwrap_or(Value::Null),
                &scope,
            )?;
            return Ok((inputs, outputs));
        }
        if node.data.kind == "loop" {
            let input = inputs
                .get("port_array")
                .or_else(|| inputs.get("port_in"))
                .cloned()
                .ok_or_else(|| invalid("Loop requires an array input on port_array"))?;
            let outputs = execute_loop(&parameters, input, &scope)?;
            return Ok((inputs, outputs));
        }

        let request = &self.plan.request;
        let output = match node.data.kind.as_str() {
            "manual_trigger" => json!(request.inputs),
            "chat_trigger" => json!(request.chat_message),
            "webhook_trigger" => request.webhook_payload.clone().unwrap(),
            "delay" => {
                let duration = parameters["duration"]
                    .as_f64()
                    .filter(|duration| duration.is_finite() && *duration >= 0.0)
                    .ok_or_else(|| invalid("Delay duration must be a nonnegative number"))?;
                let factor = match parameters["unit"].as_str() {
                    Some("ms") => 0.001,
                    Some("seconds") => 1.0,
                    Some("minutes") => 60.0,
                    Some("hours") => 3600.0,
                    _ => return Err(invalid("Invalid delay unit")),
                };
                let duration = Duration::try_from_secs_f64(duration * factor)
                    .map_err(|_| invalid("Delay duration is too large"))?;
                tokio::time::sleep(duration).await;
                inputs.get("port_in").cloned().unwrap_or(Value::Null)
            }
            "response" => {
                let explicit = parameters.get("response").and_then(|value| match value {
                    Value::String(string) if !string.trim().is_empty() => {
                        Some(Value::String(string.clone()))
                    }
                    Value::Object(_) | Value::Array(_) => Some(value.clone()),
                    _ => None,
                });
                if let Some(value) = explicit {
                    value
                } else if let Some(value) = inputs.get("port_in") {
                    value.clone()
                } else {
                    parameters
                        .get("response")
                        .cloned()
                        .unwrap_or(Value::String("".into()))
                }
            }
            "knowledge_base" => {
                let context = inputs.get("port_in").cloned().unwrap_or_else(|| {
                    json!({
                        "collection": parameters.get("collectionName").unwrap_or(&Value::Null),
                        "top_k": parameters.get("topK").unwrap_or(&json!(5)),
                    })
                });
                return Ok((
                    inputs,
                    Map::from_iter([
                        ("port_context".into(), context.clone()),
                        ("port_out".into(), context),
                    ]),
                ));
            }
            "plugin_node" => {
                let tools = json!({
                    "plugin_id": parameters.get("pluginId").unwrap_or(&Value::Null),
                    "action": parameters.get("action").unwrap_or(&Value::Null),
                });
                return Ok((
                    inputs,
                    Map::from_iter([
                        ("port_tools".into(), tools.clone()),
                        ("port_out".into(), tools),
                    ]),
                ));
            }
            "code_executor" => {
                let code = parameters
                    .get("code")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim();

                if code.is_empty() {
                    let input_val = inputs.get("port_in").cloned().unwrap_or(Value::Null);
                    let output = if input_val.is_null() {
                        json!({ "result": "" })
                    } else {
                        input_val
                    };
                    return Ok((inputs, Map::from_iter([("port_out".into(), output)])));
                }

                let lang_str = parameters
                    .get("language")
                    .and_then(|v| v.as_str())
                    .unwrap_or("python3");
                let language = ScriptLanguage::from_str_loose(lang_str);

                let mut script_inputs = inputs.clone();
                if let Some(port_in) = inputs.get("port_in") {
                    if let Value::Object(obj) = port_in {
                        for (k, v) in obj {
                            script_inputs.entry(k.clone()).or_insert_with(|| v.clone());
                        }
                    }
                }

                let res = execute_sandboxed_script(
                    language,
                    code,
                    &Value::Object(script_inputs),
                    Duration::from_secs(5),
                )
                .await?;

                let mut outputs = Map::new();
                outputs.insert("port_out".into(), res.outputs.clone());
                if let Value::Object(obj) = res.outputs {
                    for (k, v) in obj {
                        outputs.insert(k, v);
                    }
                }
                return Ok((inputs, outputs));
            }
            "docs_extractor" => {
                let input_val = inputs.get("port_in").cloned().unwrap_or(Value::Null);
                let content_str = match &input_val {
                    Value::String(s) => s.clone(),
                    Value::Null => "".into(),
                    other => display(other),
                };
                return Ok((
                    inputs,
                    Map::from_iter([
                        ("port_content".into(), Value::String(content_str.clone())),
                        (
                            "port_metadata".into(),
                            json!({
                                "format": parameters.get("outputFormat").unwrap_or(&json!("markdown"))
                            }),
                        ),
                        ("port_chunks".into(), json!([content_str.clone()])),
                        ("port_out".into(), Value::String(content_str)),
                    ]),
                ));
            }
            "sub_workflow" => {
                let input_val = inputs.get("port_in").cloned().unwrap_or(Value::Null);
                return Ok((inputs, Map::from_iter([("port_out".into(), input_val)])));
            }
            "error_handler" => {
                let err_val = inputs
                    .get("port_error")
                    .or_else(|| inputs.get("port_in"))
                    .cloned()
                    .unwrap_or(Value::Null);
                return Ok((
                    inputs,
                    Map::from_iter([
                        ("port_handled".into(), err_val.clone()),
                        ("port_out".into(), err_val),
                    ]),
                ));
            }
            "llm_processor" => {
                let model = parameters["model"]
                    .as_str()
                    .filter(|model| !model.trim().is_empty())
                    .ok_or_else(|| invalid("An LLM model is required"))?;
                inputs.insert("model".into(), Value::String(model.to_string()));
                let mut messages = Vec::new();
                if let Some(system) = parameters
                    .get("systemPrompt")
                    .filter(|value| !value.is_null())
                {
                    messages.push(ChatMessage {
                        role: "system".into(),
                        content: display(system),
                    });
                }
                if let Some(context) = inputs.get("port_context") {
                    messages.push(ChatMessage {
                        role: "system".into(),
                        content: display(context),
                    });
                }
                if let Some(tools) = inputs.get("port_tools") {
                    messages.push(ChatMessage {
                        role: "system".into(),
                        content: format!("Tools available: {}", display(tools)),
                    });
                }
                messages.extend(request.chat_history.iter().map(|message| ChatMessage {
                    role: message.role.clone(),
                    content: message.content.clone(),
                }));
                let prompt = parameters
                    .get("prompt")
                    .filter(|value| !value.is_null() && value.as_str() != Some(""))
                    .or_else(|| inputs.get("port_prompt"))
                    .cloned()
                    .ok_or_else(|| {
                        invalid("An LLM prompt or connected prompt input is required")
                    })?;
                inputs.insert("prompt".into(), prompt.clone());

                messages.push(ChatMessage {
                    role: "user".into(),
                    content: display(&prompt),
                });
                let options: LlmOptions = serde_json::from_value(parameters.clone())
                    .map_err(|error| invalid(format!("Invalid LLM options: {error}")))?;
                let mut stream = self
                    .llm
                    .chat_stream_with_options(model, messages, options)
                    .await?;
                let mut response = String::new();
                while let Some(chunk) = stream.next().await {
                    response.push_str(&chunk?);
                }
                if parameters["responseFormat"].as_str() == Some("json_object") {
                    let value: Value = serde_json::from_str(&response)
                        .map_err(|_| invalid("The LLM response was not valid JSON"))?;
                    if !value.is_object() {
                        return Err(invalid("The LLM response was not a JSON object"));
                    }
                    value
                } else {
                    Value::String(response)
                }
            }
            _ => return Err(invalid(format!("Unsupported node: {}", node.data.kind))),
        };

        Ok((
            inputs,
            Map::from_iter([(output_port(&node.data.kind).into(), output)]),
        ))
    }
}
