use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone)]
pub struct KnowledgeChunk {
    pub uuid: Uuid,
    pub document_uuid: Uuid,
    pub collection_uuid: Uuid,
    pub ordinal: i32,
    pub content: String,
    pub metadata: String,
    pub embedding: Option<Vec<f32>>,
    pub created_at: DateTime<Utc>,
}

impl KnowledgeChunk {
    pub fn new(
        document_uuid: Uuid,
        collection_uuid: Uuid,
        ordinal: i32,
        content: String,
        metadata: Option<String>,
    ) -> Result<Self, DomainError> {
        if content.trim().is_empty() {
            return Err(DomainError::Validation(
                "chunk content must not be empty".into(),
            ));
        }

        Ok(Self {
            uuid: Uuid::new_v4(),
            document_uuid,
            collection_uuid,
            ordinal,
            content,
            metadata: metadata.unwrap_or_else(|| "{}".to_string()),
            embedding: None,
            created_at: Utc::now(),
        })
    }

    pub fn with_embedding(mut self, embedding: Vec<f32>) -> Self {
        self.embedding = Some(embedding);
        self
    }
}
