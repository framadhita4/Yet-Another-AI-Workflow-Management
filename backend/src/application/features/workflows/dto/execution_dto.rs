use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct WorkflowExecuteRequest {
    pub trigger_type: String,
    pub nodes: Option<serde_json::Value>,
    pub edges: Option<serde_json::Value>,
    pub chat_message: Option<String>,
    pub trigger_node_id: Option<String>,
    #[serde(default)]
    pub inputs: serde_json::Map<String, serde_json::Value>,
    #[serde(default)]
    pub chat_history: Vec<ChatHistoryMessage>,
    pub session_id: Option<String>,
    pub webhook_payload: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
pub struct ChatHistoryMessage {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Serialize)]
pub struct ExecutionEventPayload {
    pub step: u64,
    pub event_type: String,
    pub worker_id: Option<String>,
    pub message: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inputs: Option<serde_json::Map<String, serde_json::Value>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub outputs: Option<serde_json::Map<String, serde_json::Value>>,
}
