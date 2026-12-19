use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::domain::entities::knowledge_collection::KnowledgeCollection;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KnowledgeCollectionDto {
    pub uuid: Uuid,
    pub name: String,
    pub description: Option<String>,
    pub document_count: i64,
    pub rag_config: serde_json::Value,
    pub created_at: DateTime<Utc>,
    pub updated_at: Option<DateTime<Utc>>,
}

impl KnowledgeCollectionDto {
    pub fn from_entity(entity: KnowledgeCollection, document_count: i64) -> Self {
        let rag_config = serde_json::from_str(&entity.rag_config)
            .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));

        Self {
            uuid: entity.uuid,
            name: entity.name,
            description: entity.description,
            document_count,
            rag_config,
            created_at: entity.audit.created_at,
            updated_at: entity.audit.updated_at,
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateCollectionRequestDto {
    pub name: String,
    pub description: Option<String>,
    pub rag_config: serde_json::Value,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCollectionRequestDto {
    pub name: Option<String>,
    pub description: Option<Option<String>>,
    pub rag_config: Option<serde_json::Value>,
}
