mod graph;
mod logic;
mod plan;
mod runtime;

use std::collections::{HashMap, HashSet};

use crate::application::errors::app_error::AppError;

use self::graph::{Edge, Node};
use super::dto::execution_dto::WorkflowExecuteRequest;
use super::trigger_validation::validate_trigger;
use super::variables::{display, Variables};

#[cfg(test)]
use super::dto::execution_dto::ExecutionEventPayload;
#[cfg(test)]
use crate::application::ports::services::llm_service::{ChatMessage, LlmService};
#[cfg(test)]
use futures::{Stream, StreamExt};
#[cfg(test)]
use serde_json::{json, Map, Value};
#[cfg(test)]
use std::sync::Arc;

fn invalid(message: impl Into<String>) -> AppError {
    AppError::Validation(message.into())
}

/// Validated, deterministic topological plan for the selected trigger's branch.
/// Compilation happens before the SSE response or any node side effects.
pub struct ExecutionPlan {
    request: WorkflowExecuteRequest,
    nodes: HashMap<String, Node>,
    edges: Vec<Edge>,
    order: Vec<String>,
    ancestors: HashMap<String, HashSet<String>>,
}

#[cfg(test)]
mod tests;
