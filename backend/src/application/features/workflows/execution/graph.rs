use serde::Deserialize;
use serde_json::Value;

#[derive(Debug, Clone, Deserialize)]
pub(super) struct Node {
    pub(super) id: String,
    pub(super) data: NodeData,
}

#[derive(Debug, Clone, Deserialize)]
pub(super) struct NodeData {
    #[serde(rename = "type")]
    pub(super) kind: String,
    #[serde(default)]
    pub(super) parameters: Value,
    #[serde(default)]
    pub(super) outputs: Vec<Port>,
    #[serde(default)]
    pub(super) inputs: Vec<Port>,
}

#[derive(Debug, Clone, Deserialize)]
pub(super) struct Port {
    pub(super) id: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct Edge {
    pub(super) source: String,
    pub(super) target: String,
    source_handle: Option<String>,
    target_handle: Option<String>,
    #[serde(default)]
    data: Value,
}

impl Edge {
    pub(super) fn source_port<'a>(&'a self, source: &'a Node) -> &'a str {
        self.source_handle
            .as_deref()
            .filter(|id| !id.is_empty())
            .or_else(|| self.data["sourcePortId"].as_str())
            .unwrap_or_else(|| default_output_port(source))
    }

    pub(super) fn target_port<'a>(&'a self, target: &Node) -> &'a str {
        self.target_handle
            .as_deref()
            .filter(|id| !id.is_empty())
            .or_else(|| self.data["targetPortId"].as_str())
            .unwrap_or(match target.data.kind.as_str() {
                "llm_processor" => "port_prompt",
                "loop" => "port_array",
                "error_handler" => "port_error",
                _ => "port_in",
            })
    }
}

impl Node {
    pub(super) fn has_output_port(&self, port: &str) -> bool {
        if self.data.outputs.iter().any(|output| output.id == port) {
            return true;
        }
        match self.data.kind.as_str() {
            "condition" => {
                [
                    "port_true",
                    "port_false",
                    "port_if",
                    "port_else",
                    "port_out",
                ]
                .contains(&port)
                    || port.starts_with("port_")
            }
            "loop" => ["port_done", "port_item", "port_out"].contains(&port),
            "docs_extractor" => {
                ["port_content", "port_metadata", "port_chunks", "port_out"].contains(&port)
            }
            "knowledge_base" => ["port_context", "port_out"].contains(&port),
            "plugin_node" => ["port_tools", "port_out"].contains(&port),
            "error_handler" => ["port_handled", "port_error", "port_out"].contains(&port),
            "llm_processor" | "response" => {
                ["port_response", "port_message", "port_out"].contains(&port)
            }
            "chat_trigger" => ["port_message", "port_out"].contains(&port),
            "webhook_trigger" => ["port_payload", "port_out"].contains(&port),
            _ => port == "port_out",
        }
    }
}

fn default_output_port(node: &Node) -> &str {
    if let Some(first) = node.data.outputs.first() {
        return &first.id;
    }
    match node.data.kind.as_str() {
        "condition" => "port_true",
        "loop" => "port_done",
        "knowledge_base" => "port_context",
        "plugin_node" => "port_tools",
        "docs_extractor" => "port_content",
        "error_handler" => "port_handled",
        kind => output_port(kind),
    }
}

pub(super) fn output_port(kind: &str) -> &'static str {
    match kind {
        "chat_trigger" => "port_message",
        "webhook_trigger" => "port_payload",
        "llm_processor" | "response" => "port_response",
        "condition" => "port_true",
        "loop" => "port_done",
        "knowledge_base" => "port_context",
        "plugin_node" => "port_tools",
        "docs_extractor" => "port_content",
        "error_handler" => "port_handled",
        _ => "port_out",
    }
}
