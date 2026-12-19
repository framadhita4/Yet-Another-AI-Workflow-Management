use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::application::ports::repositories::knowledge_chunk_repository::ScoredChunk;
use crate::domain::entities::knowledge_chunk::KnowledgeChunk;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KnowledgeChunkDto {
    pub uuid: Uuid,
    pub document_uuid: Uuid,
    pub ordinal: i32,
    pub content: String,
    pub metadata: serde_json::Value,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub score: Option<f64>,
}

impl From<KnowledgeChunk> for KnowledgeChunkDto {
    fn from(chunk: KnowledgeChunk) -> Self {
        let metadata = serde_json::from_str(&chunk.metadata)
            .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));

        Self {
            uuid: chunk.uuid,
            document_uuid: chunk.document_uuid,
            ordinal: chunk.ordinal,
            content: chunk.content,
            metadata,
            score: None,
        }
    }
}

impl From<ScoredChunk> for KnowledgeChunkDto {
    fn from(scored: ScoredChunk) -> Self {
        let metadata = serde_json::from_str(&scored.chunk.metadata)
            .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));

        Self {
            uuid: scored.chunk.uuid,
            document_uuid: scored.chunk.document_uuid,
            ordinal: scored.chunk.ordinal,
            content: scored.chunk.content,
            metadata,
            score: Some(scored.score),
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchChunksRequestDto {
    pub collection_uuid: Uuid,
    pub query: String,
    pub top_k: Option<i64>,
}
