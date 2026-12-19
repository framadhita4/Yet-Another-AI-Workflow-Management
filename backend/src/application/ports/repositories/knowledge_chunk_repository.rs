use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::knowledge_chunk::KnowledgeChunk;

#[derive(Debug, Clone)]
pub struct ScoredChunk {
    pub chunk: KnowledgeChunk,
    pub score: f64,
}

#[async_trait]
pub trait KnowledgeChunkRepository: Send + Sync {
    async fn insert_batch(&self, chunks: &[KnowledgeChunk]) -> Result<(), AppError>;
    async fn list_by_document(&self, document_uuid: Uuid) -> Result<Vec<KnowledgeChunk>, AppError>;
    async fn list_by_collection(
        &self,
        collection_uuid: Uuid,
    ) -> Result<Vec<KnowledgeChunk>, AppError>;
    async fn search_by_content(
        &self,
        collection_uuid: Uuid,
        query: &str,
        limit: i64,
    ) -> Result<Vec<KnowledgeChunk>, AppError>;
    async fn search_by_vector(
        &self,
        collection_uuid: Uuid,
        embedding: &[f32],
        limit: i64,
        score_threshold: Option<f64>,
    ) -> Result<Vec<ScoredChunk>, AppError>;
    async fn search_hybrid(
        &self,
        collection_uuid: Uuid,
        query: &str,
        embedding: &[f32],
        limit: i64,
        score_threshold: Option<f64>,
    ) -> Result<Vec<ScoredChunk>, AppError>;
    async fn delete_by_document(&self, document_uuid: Uuid) -> Result<(), AppError>;
    async fn delete_by_collection(&self, collection_uuid: Uuid) -> Result<(), AppError>;
}
