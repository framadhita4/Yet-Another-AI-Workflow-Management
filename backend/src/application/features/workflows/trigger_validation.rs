use super::dto::execution_dto::WorkflowExecuteRequest;
use crate::application::errors::app_error::AppError;
use std::collections::HashSet;

pub(super) fn validate_trigger(payload: &WorkflowExecuteRequest) -> Result<String, AppError> {
    let invalid = |message: &str| AppError::Validation(message.to_owned());
    if !["manual", "chat", "webhook"].contains(&payload.trigger_type.as_str()) {
        return Err(invalid("Unsupported trigger type"));
    }
    let nodes = payload
        .nodes
        .as_ref()
        .and_then(|value| value.as_array())
        .ok_or_else(|| invalid("Workflow nodes are required"))?;
    let edges = payload
        .edges
        .as_ref()
        .and_then(|value| value.as_array())
        .ok_or_else(|| invalid("Workflow edges are required"))?;
    let expected_type = format!("{}_trigger", payload.trigger_type);
    let candidates: Vec<_> = nodes
        .iter()
        .filter(|node| {
            node["data"]["type"].as_str() == Some(expected_type.as_str())
                && payload
                    .trigger_node_id
                    .as_ref()
                    .is_none_or(|id| node["id"].as_str() == Some(id.as_str()))
        })
        .collect();
    if candidates.len() != 1 {
        return Err(invalid("Select one matching starting trigger"));
    }
    let trigger = candidates[0];
    let trigger_id = trigger["id"]
        .as_str()
        .ok_or_else(|| invalid("The trigger needs an ID"))?;
    if edges
        .iter()
        .any(|edge| edge["target"].as_str() == Some(trigger_id))
    {
        return Err(invalid(
            "The starting trigger cannot have incoming connections",
        ));
    }
    let parameters = &trigger["data"]["parameters"];
    let mut input_names = HashSet::new();
    if let Some(inputs) = parameters["inputVariables"].as_array() {
        for input in inputs {
            let name = input["name"].as_str().unwrap_or("");
            let valid_name = !name.is_empty()
                && name.chars().enumerate().all(|(i, c)| {
                    c == '_' || c.is_ascii_alphabetic() || (i > 0 && c.is_ascii_digit())
                });
            if !valid_name || !input_names.insert(name) {
                return Err(invalid("Trigger input names must be valid and unique"));
            }
            let Some(value) = payload.inputs.get(name) else {
                if input["required"].as_bool() == Some(true) {
                    return Err(invalid(&format!("Missing required input: {name}")));
                }
                continue;
            };
            let valid = match input["type"].as_str() {
                Some("string") => value.as_str().is_some_and(|text| {
                    input["required"].as_bool() != Some(true) || !text.trim().is_empty()
                }),
                Some("number") => value.is_number(),
                Some("boolean") => value.is_boolean(),
                Some("json") => true,
                _ => false,
            };
            if !valid {
                return Err(invalid(&format!("Invalid value for input: {name}")));
            }
        }
    }
    if payload.trigger_type == "chat" {
        if payload
            .chat_message
            .as_ref()
            .is_none_or(|message| message.trim().is_empty())
        {
            return Err(invalid("A chat message is required"));
        }
        if payload
            .session_id
            .as_ref()
            .is_none_or(|id| id.trim().is_empty())
        {
            return Err(invalid("A conversation session ID is required"));
        }
        let memory_enabled = parameters["memory"]["enabled"].as_bool().unwrap_or(false);
        let limit = parameters["memory"]["maxMessages"]
            .as_u64()
            .unwrap_or(20)
            .clamp(1, 100) as usize;
        if (!memory_enabled && !payload.chat_history.is_empty())
            || payload.chat_history.len() > limit
        {
            return Err(invalid("Chat history exceeds the configured memory window"));
        }
        if payload.chat_history.iter().any(|message| {
            !["user", "assistant"].contains(&message.role.as_str())
                || message.content.trim().is_empty()
        }) {
            return Err(invalid(
                "Chat history must contain user or assistant messages",
            ));
        }
    }
    if payload.trigger_type == "webhook"
        && payload
            .webhook_payload
            .as_ref()
            .is_none_or(|value| !value.is_object())
    {
        return Err(invalid("A sample webhook payload must be a JSON object"));
    }
    Ok(trigger_id.to_owned())
}
