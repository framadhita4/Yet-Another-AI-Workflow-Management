use super::*;
use async_trait::async_trait;
use std::pin::Pin;
use std::sync::Mutex;

#[derive(Default)]
struct EchoLlm {
    prompts: Mutex<Vec<Vec<String>>>,
}

#[async_trait]
impl LlmService for EchoLlm {
    async fn chat_stream(
        &self,
        _: &str,
        messages: Vec<ChatMessage>,
    ) -> Result<Pin<Box<dyn Stream<Item = Result<String, anyhow::Error>> + Send>>, anyhow::Error>
    {
        let reply = messages.last().unwrap().content.clone();
        self.prompts
            .lock()
            .unwrap()
            .push(messages.into_iter().map(|m| m.content).collect());
        Ok(Box::pin(futures::stream::iter([Ok(reply)])))
    }
}

fn node(id: &str, kind: &str, parameters: Value) -> Value {
    json!({"id":id, "data":{"type":kind, "parameters":parameters}})
}

fn delay(id: &str) -> Value {
    node(id, "delay", json!({"duration":0,"unit":"ms"}))
}
fn response(id: &str, template: &str) -> Value {
    node(id, "response", json!({"response": template}))
}
fn condition(id: &str, parameters: Value) -> Value {
    json!({
        "id": id,
        "data": {
            "type": "condition",
            "parameters": parameters,
            "outputs": [{"id":"port_true"},{"id":"port_false"}]
        }
    })
}
fn loop_node(id: &str, parameters: Value) -> Value {
    json!({
        "id": id,
        "data": {
            "type": "loop",
            "parameters": parameters,
            "outputs": [{"id":"port_item"},{"id":"port_done"}]
        }
    })
}
fn llm(id: &str, prompt: &str) -> Value {
    node(
        id,
        "llm_processor",
        json!({"provider":"yawm:openai","model":"test","prompt":prompt}),
    )
}
fn request(nodes: Value, edges: Value) -> WorkflowExecuteRequest {
    serde_json::from_value(json!({
        "trigger_type":"manual", "trigger_node_id":"start", "nodes":nodes,"edges":edges,
        "inputs":{"count":0,"enabled":false,"person":{"name":"Ada"}}
    }))
    .unwrap()
}
fn start() -> Value {
    node("start", "manual_trigger", json!({}))
}
async fn run(request: WorkflowExecuteRequest) -> Vec<ExecutionEventPayload> {
    ExecutionPlan::compile(request)
        .unwrap()
        .stream(Arc::new(EchoLlm::default()))
        .collect()
        .await
}

#[tokio::test]
async fn executes_out_of_order_nodes_and_preserves_trigger_values_downstream() {
    let events = run(request(
        json!([
            llm(
                "last",
                "@{middle:port_out.person.name}: @{inputs.enabled}: @{inputs.count}"
            ),
            delay("middle"),
            start(),
            delay("unconnected")
        ]),
        json!([
            {"source":"middle","target":"last"}, {"source":"start","target":"middle"}
        ]),
    ))
    .await;
    let completed: Vec<_> = events
        .iter()
        .filter(|e| e.event_type == "WorkerCompleted")
        .collect();
    assert_eq!(
        completed
            .iter()
            .map(|e| e.worker_id.as_deref().unwrap())
            .collect::<Vec<_>>(),
        ["start", "middle", "last"]
    );
    assert_eq!(
        completed[1].outputs.as_ref().unwrap()["port_out"]["enabled"],
        json!(false)
    );
    assert_eq!(
        completed[2].outputs.as_ref().unwrap()["port_response"],
        json!("Ada: false: 0")
    );
    assert_eq!(events.last().unwrap().event_type, "Finished");
    assert!(events
        .iter()
        .enumerate()
        .all(|(step, e)| step as u64 == e.step));
}

#[tokio::test]
async fn waits_for_all_predecessors_at_a_join() {
    let req = request(
        json!([
            start(),
            llm("join", "@{left:port_response} + @{right:port_response}"),
            llm("left", "left"),
            delay("longer"),
            llm("right", "right")
        ]),
        json!([
            {"source":"start","target":"left"}, {"source":"start","target":"longer"},
            {"source":"longer","target":"right"},
            {"source":"left","target":"join","targetHandle":"port_prompt"},
            {"source":"right","target":"join","targetHandle":"port_context"}
        ]),
    );
    let events = run(req).await;
    let join = events
        .iter()
        .find(|e| e.worker_id.as_deref() == Some("join") && e.event_type == "WorkerCompleted")
        .unwrap();
    assert_eq!(
        join.outputs.as_ref().unwrap()["port_response"],
        json!("left + right")
    );
}

#[tokio::test]
async fn missing_or_sibling_variables_stop_execution_without_success() {
    for reference in ["@{inputs.missing}", "@{sibling:port_response}"] {
        let events = run(request(
            json!([
                start(),
                llm("sibling", "private"),
                llm("bad", reference),
                delay("after")
            ]),
            json!([
                {"source":"start","target":"sibling"}, {"source":"start","target":"bad"},
                {"source":"bad","target":"after"}
            ]),
        ))
        .await;
        assert_eq!(events.last().unwrap().event_type, "WorkerFailed");
        assert_eq!(events.last().unwrap().worker_id.as_deref(), Some("bad"));
        assert!(!events
            .iter()
            .any(|e| e.worker_id.as_deref() == Some("after") || e.event_type == "Finished"));
    }
}

#[tokio::test]
async fn chat_context_and_history_reach_llm_and_emit_a_reply() {
    let mut req = request(
        json!([
            node(
                "start",
                "chat_trigger",
                json!({"memory":{"enabled":true,"maxMessages":2}})
            ),
            llm(
                "reply",
                "@{chat.message} / @{chat.session_id} / @{chat.history.0.content}"
            )
        ]),
        json!([{"source":"start","target":"reply"}]),
    );
    req.trigger_type = "chat".into();
    req.chat_message = Some("Hello".into());
    req.session_id = Some("session-1".into());
    req.chat_history =
        serde_json::from_value(json!([{"role":"user","content":"Earlier"}])).unwrap();
    let llm = Arc::new(EchoLlm::default());
    let events: Vec<_> = ExecutionPlan::compile(req)
        .unwrap()
        .stream(llm.clone())
        .collect()
        .await;
    assert_eq!(llm.prompts.lock().unwrap()[0][0], "Earlier");
    let reply = events
        .iter()
        .find(|e| e.event_type == "AssistantMessage")
        .unwrap();
    assert_eq!(
        reply.message.as_deref(),
        Some("Hello / session-1 / Earlier")
    );
}

#[tokio::test]
async fn webhook_payload_is_available_multiple_nodes_downstream() {
    let mut req = request(
        json!([
            node("start", "webhook_trigger", json!({})),
            delay("middle"),
            llm("last", "@{payload.user.name}")
        ]),
        json!([{"source":"start","target":"middle"},{"source":"middle","target":"last"}]),
    );
    req.trigger_type = "webhook".into();
    req.webhook_payload = Some(json!({"user":{"name":"Ada"}}));
    let events = run(req).await;
    assert!(events.iter().any(|e| e
        .outputs
        .as_ref()
        .is_some_and(|o| o.get("port_response") == Some(&json!("Ada")))));
}

#[test]
fn rejects_invalid_graphs_before_execution() {
    for (nodes, edges) in [
        (
            json!([start(), delay("a"), delay("b")]),
            json!([
                {"source":"start","target":"a"},{"source":"a","target":"b"},{"source":"b","target":"a"}
            ]),
        ),
        (
            json!([start(), delay("a")]),
            json!([{"source":"start","target":"missing"}]),
        ),
        (
            json!([start(), delay("a"), delay("a")]),
            json!([{"source":"start","target":"a"}]),
        ),
        (
            json!([start(), delay("a")]),
            json!([{"source":"start","target":"a"},{"source":"a","target":"start"}]),
        ),
        (
            json!([start(), delay("a")]),
            json!([{"source":"start","target":"a","sourceHandle":"unknown"}]),
        ),
        (
            json!([
                start(),
                delay("a"),
                node("other", "manual_trigger", json!({}))
            ]),
            json!([
                {"source":"start","target":"a"},{"source":"other","target":"a"}
            ]),
        ),
        (
            json!([start(), node("unknown", "unknown_node", json!({}))]),
            json!([{"source":"start","target":"unknown"}]),
        ),
    ] {
        assert!(ExecutionPlan::compile(request(nodes, edges)).is_err());
    }
}

#[test]
fn accepts_all_frontend_node_types_during_plan_compilation() {
    for kind in [
        "knowledge_base",
        "plugin_node",
        "code_executor",
        "docs_extractor",
        "sub_workflow",
        "error_handler",
    ] {
        let downstream = node("downstream", kind, json!({}));
        let result = ExecutionPlan::compile(request(
            json!([start(), downstream]),
            json!([{"source":"start","target":"downstream"}]),
        ));

        assert!(result.is_ok(), "frontend node type {kind} was rejected");
    }
}

#[test]
fn validates_required_inputs_and_disabled_chat_memory() {
    let mut req = request(
        json!([
            node(
                "start",
                "manual_trigger",
                json!({"inputVariables":[
                    {"name":"count","type":"number","required":true},
                    {"name":"enabled","type":"boolean","required":true}
                ]})
            ),
            delay("a")
        ]),
        json!([{"source":"start","target":"a"}]),
    );
    assert!(ExecutionPlan::compile(req.clone()).is_ok());
    req.inputs.remove("count");
    assert!(ExecutionPlan::compile(req).is_err());
    let mut req = request(
        json!([node("start", "chat_trigger", json!({})), delay("a")]),
        json!([{"source":"start","target":"a"}]),
    );
    req.trigger_type = "chat".into();
    req.chat_message = Some("Hello".into());
    req.session_id = Some("s".into());
    req.chat_history =
        serde_json::from_value(json!([{"role":"user","content":"Earlier"}])).unwrap();
    assert!(ExecutionPlan::compile(req).is_err());
}

#[tokio::test]
async fn independent_runs_do_not_share_outputs() {
    let req = request(
        json!([start(), delay("a")]),
        json!([{"source":"start","target":"a"}]),
    );
    let mut other = req.clone();
    other.inputs.insert("count".into(), json!(99));
    let (first, second) = tokio::join!(run(req), run(other));
    assert_eq!(
        first[4].outputs.as_ref().unwrap()["port_out"]["count"],
        json!(0)
    );
    assert_eq!(
        second[4].outputs.as_ref().unwrap()["port_out"]["count"],
        json!(99)
    );
}

#[tokio::test]
async fn condition_activates_one_branch_and_skips_the_other() {
    let events = run(request(
        json!([
            start(),
            condition(
                "choice",
                json!([
                    {"type":"if","matchType":"and","rules":[
                        {"field":{"id":"inputs.count"},"operator":"eq","value":"0"}
                    ]},
                    {"type":"else","matchType":"and","rules":[]}
                ])
            ),
            response("yes", "matched"),
            response("no", "not matched")
        ]),
        json!([
            {"source":"start","target":"choice"},
            {"source":"choice","target":"yes","sourceHandle":"port_true"},
            {"source":"choice","target":"no","sourceHandle":"port_false"}
        ]),
    ))
    .await;

    let choice = events
        .iter()
        .find(|event| {
            event.worker_id.as_deref() == Some("choice") && event.event_type == "WorkerCompleted"
        })
        .unwrap();
    assert_eq!(
        choice.outputs.as_ref().unwrap()["port_true"]["count"],
        json!(0)
    );
    assert!(events.iter().any(|event| {
        event.worker_id.as_deref() == Some("yes") && event.event_type == "WorkerCompleted"
    }));
    assert!(events.iter().any(|event| {
        event.worker_id.as_deref() == Some("no") && event.event_type == "WorkerSkipped"
    }));
    assert_eq!(events.last().unwrap().event_type, "Finished");
}

#[tokio::test]
async fn loop_caps_items_and_honors_sequential_termination() {
    let mut workflow = request(
        json!([
            start(),
            loop_node(
                "items",
                json!({
                    "itemVariable":"current",
                    "maxIterations":3,
                    "parallel":false,
                    "terminationCondition":{
                        "type":"if",
                        "matchType":"and",
                        "rules":[{"field":{"id":"current"},"operator":"gte","value":"2"}]
                    }
                })
            ),
            response("done", "@{items:port_done}")
        ]),
        json!([
            {"source":"start","target":"items","targetHandle":"port_array"},
            {"source":"items","target":"done","sourceHandle":"port_done"}
        ]),
    );
    workflow.inputs.insert("items".into(), json!([1, 2, 3, 4]));

    let events = run(workflow).await;
    let completed = events
        .iter()
        .find(|event| {
            event.worker_id.as_deref() == Some("items") && event.event_type == "WorkerCompleted"
        })
        .unwrap();
    assert_eq!(
        completed.outputs.as_ref().unwrap()["port_done"],
        json!([1, 2])
    );
    assert_eq!(
        completed.outputs.as_ref().unwrap()["port_item"],
        json!([1, 2])
    );
}

#[tokio::test]
async fn structured_llm_outputs_resolve_in_later_prompts() {
    let mut producer = llm("producer", r#"{"items":[{"name":"Ada"}]}"#);
    producer["data"]["parameters"]["responseFormat"] = json!("json_object");
    let events = run(request(
        json!([
            start(),
            producer,
            llm("consumer", "Hello @{producer:port_response.items.0.name}")
        ]),
        json!([
            {"source":"start","target":"producer"},
            {"source":"producer","target":"consumer"}
        ]),
    ))
    .await;
    let completed = events
        .iter()
        .find(|e| e.worker_id.as_deref() == Some("consumer") && e.event_type == "WorkerCompleted")
        .unwrap();
    assert_eq!(
        completed.outputs.as_ref().unwrap()["port_response"],
        json!("Hello Ada")
    );
}

struct FailingLlm;

#[async_trait]
impl LlmService for FailingLlm {
    async fn chat_stream(
        &self,
        _: &str,
        _: Vec<ChatMessage>,
    ) -> Result<Pin<Box<dyn Stream<Item = Result<String, anyhow::Error>> + Send>>, anyhow::Error>
    {
        Ok(Box::pin(futures::stream::iter([
            Ok("partial response".into()),
            Err(anyhow::anyhow!("provider disconnected")),
        ])))
    }
}

#[tokio::test]
async fn provider_failure_does_not_publish_partial_outputs_or_run_dependents() {
    let req = request(
        json!([start(), llm("llm", "hello"), delay("after")]),
        json!([
            {"source":"start","target":"llm"},{"source":"llm","target":"after"}
        ]),
    );
    let events: Vec<_> = ExecutionPlan::compile(req)
        .unwrap()
        .stream(Arc::new(FailingLlm))
        .collect()
        .await;
    assert_eq!(events.last().unwrap().event_type, "WorkerFailed");
    assert!(events
        .last()
        .unwrap()
        .message
        .as_ref()
        .unwrap()
        .contains("provider disconnected"));
    assert!(!events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("after")));
    assert!(!events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("llm") && e.outputs.is_some()));
}

#[tokio::test]
async fn dropping_stream_before_worker_execution_prevents_provider_calls() {
    let req = request(
        json!([start(), llm("llm", "hello")]),
        json!([{"source":"start","target":"llm"}]),
    );
    let llm = Arc::new(EchoLlm::default());
    let mut stream = Box::pin(ExecutionPlan::compile(req).unwrap().stream(llm.clone()));
    for expected in [
        "Started",
        "WorkerStarted",
        "WorkerCompleted",
        "WorkerStarted",
    ] {
        assert_eq!(stream.next().await.unwrap().event_type, expected);
    }
    drop(stream);
    assert!(llm.prompts.lock().unwrap().is_empty());
}

#[tokio::test]
async fn executes_response_node_and_emits_assistant_message_in_chat() {
    let req = WorkflowExecuteRequest {
        trigger_type: "chat".into(),
        trigger_node_id: Some("start".into()),
        nodes: Some(json!([
            node("start", "chat_trigger", json!({})),
            llm("llm", "Echo @{chat.message}"),
            response("resp", "Final: @{llm:port_response}")
        ])),
        edges: Some(json!([
            {"source":"start","target":"llm"},
            {"source":"llm","target":"resp"}
        ])),
        inputs: Map::new(),
        chat_message: Some("Hello there".into()),
        chat_history: Vec::new(),
        session_id: Some("sess-1".into()),
        webhook_payload: None,
    };
    let events = run(req).await;
    let assistant = events
        .iter()
        .find(|e| e.event_type == "AssistantMessage")
        .unwrap();
    assert_eq!(assistant.worker_id.as_deref(), Some("resp"));
    assert_eq!(
        assistant.message.as_deref(),
        Some("Final: Echo Hello there")
    );

    let resp_completed = events
        .iter()
        .find(|e| e.worker_id.as_deref() == Some("resp") && e.event_type == "WorkerCompleted")
        .unwrap();
    assert_eq!(
        resp_completed.outputs.as_ref().unwrap()["port_response"],
        json!("Final: Echo Hello there")
    );
}

#[tokio::test]
async fn response_node_falls_back_to_port_in_when_template_empty() {
    let req = request(
        json!([
            start(),
            delay("middle"),
            node("resp", "response", json!({"response": ""}))
        ]),
        json!([
            {"source":"start","target":"middle"},
            {"source":"middle","target":"resp"}
        ]),
    );
    let events = run(req).await;
    let resp_completed = events
        .iter()
        .find(|e| e.worker_id.as_deref() == Some("resp") && e.event_type == "WorkerCompleted")
        .unwrap();
    assert_eq!(
        resp_completed.outputs.as_ref().unwrap()["port_response"]["person"]["name"],
        json!("Ada")
    );
}

#[tokio::test]
async fn condition_supports_port_if_and_port_else_handles() {
    let events = run(request(
        json!([
            start(),
            json!({
                "id": "node_condition",
                "data": {
                    "type": "condition",
                    "outputs": [{"id": "port_if"}, {"id": "port_else"}],
                    "parameters": [
                        {
                            "type": "if",
                            "matchType": "and",
                            "rules": [{"field": {"value": "person.name"}, "operator": "eq", "value": "Ada"}]
                        },
                        {
                            "type": "else",
                            "matchType": "and",
                            "rules": []
                        }
                    ]
                }
            }),
            response("yes", "Matched if branch"),
            response("no", "Matched else branch")
        ]),
        json!([
            {"source": "start", "target": "node_condition"},
            {"source": "node_condition", "target": "yes", "sourceHandle": "port_if"},
            {"source": "node_condition", "target": "no", "sourceHandle": "port_else"}
        ]),
    ))
    .await;

    assert!(events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("yes") && e.event_type == "WorkerCompleted"));
    assert!(events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("no") && e.event_type == "WorkerSkipped"));
}

#[tokio::test]
async fn auxiliary_nodes_feed_llm_processor_and_execute_successfully() {
    let events = run(request(
        json!([
            start(),
            node("kb", "knowledge_base", json!({"collectionName": "Docs"})),
            node("plugin", "plugin_node", json!({"pluginId": "calculator"})),
            node("extractor", "docs_extractor", json!({"outputFormat": "markdown"})),
            node("code", "code_executor", json!({})),
            node("sub", "sub_workflow", json!({})),
            node("error", "error_handler", json!({})),
            llm("llm", "Prompt: @{start:port_out.person.name}")
        ]),
        json!([
            {"source": "start", "target": "extractor"},
            {"source": "extractor", "target": "code", "sourceHandle": "port_content"},
            {"source": "code", "target": "sub"},
            {"source": "sub", "target": "error"},
            {"source": "error", "target": "llm", "sourceHandle": "port_handled", "targetHandle": "port_prompt"},
            {"source": "kb", "target": "llm", "sourceHandle": "port_context", "targetHandle": "port_context"},
            {"source": "plugin", "target": "llm", "sourceHandle": "port_tools", "targetHandle": "port_tools"}
        ]),
    ))
    .await;

    assert!(events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("kb") && e.event_type == "WorkerCompleted"));
    assert!(events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("plugin") && e.event_type == "WorkerCompleted"));
    assert!(events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("llm") && e.event_type == "WorkerCompleted"));
    assert_eq!(events.last().unwrap().event_type, "Finished");
}

#[tokio::test]
async fn condition_evaluates_llm_response_via_chat_message_field() {
    let events = run(request(
        json!([
            start(),
            llm("llm", "Echo Ada"),
            condition(
                "choice",
                json!([
                    {
                        "type": "if",
                        "matchType": "and",
                        "rules": [
                            {"field": {"id": "chat.message"}, "operator": "contains", "value": "Echo Ada"}
                        ]
                    },
                    {
                        "type": "else",
                        "matchType": "and",
                        "rules": []
                    }
                ])
            ),
            response("yes", "Matched if branch"),
            response("no", "Matched else branch")
        ]),
        json!([
            {"source": "start", "target": "llm"},
            {"source": "llm", "target": "choice"},
            {"source": "choice", "target": "yes", "sourceHandle": "port_true"},
            {"source": "choice", "target": "no", "sourceHandle": "port_false"}
        ]),
    ))
    .await;

    assert!(events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("yes") && e.event_type == "WorkerCompleted"));
    assert!(events
        .iter()
        .any(|e| e.worker_id.as_deref() == Some("no") && e.event_type == "WorkerSkipped"));
}
