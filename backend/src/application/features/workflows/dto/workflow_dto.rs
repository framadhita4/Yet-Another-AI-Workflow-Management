use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::domain::entities::app_workflow::AppWorkflow;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppWorkflowDto {
    pub uuid: Uuid,
    pub app_uuid: Uuid,
    pub name: String,
    pub description: Option<String>,
    pub icon: Option<String>,
    pub version: i32,
    pub nodes: serde_json::Value,
    pub edges: serde_json::Value,
    pub created_at: DateTime<Utc>,
    pub updated_at: Option<DateTime<Utc>>,
}

impl AppWorkflowDto {
    pub fn from_entity(entity: AppWorkflow) -> Self {
        let nodes = serde_json::from_str(&entity.nodes).unwrap_or(serde_json::Value::Array(vec![]));
        let edges = serde_json::from_str(&entity.edges).unwrap_or(serde_json::Value::Array(vec![]));

        Self {
            uuid: entity.uuid,
            app_uuid: entity.app_uuid,
            name: entity.name,
            description: entity.description,
            icon: entity.icon,
            version: entity.version,
            nodes,
            edges,
            created_at: entity.audit.created_at,
            updated_at: entity.audit.updated_at,
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateWorkflowRequestDto {
    pub name: String,
    pub description: Option<String>,
    pub icon: Option<String>,
    pub nodes: Option<serde_json::Value>,
    pub edges: Option<serde_json::Value>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateWorkflowRequestDto {
    pub name: Option<String>,
    pub description: Option<Option<String>>,
    pub icon: Option<Option<String>>,
    pub nodes: Option<serde_json::Value>,
    pub edges: Option<serde_json::Value>,
}

