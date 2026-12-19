use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::knowledge_document::KnowledgeDocument;

#[async_trait]
pub trait KnowledgeDocumentRepository: Send + Sync {
    async fn list_by_collection(
        &self,
        collection_uuid: Uuid,
    ) -> Result<Vec<KnowledgeDocument>, AppError>;
    async fn get_by_uuid(&self, uuid: Uuid) -> Result<Option<KnowledgeDocument>, AppError>;
    async fn insert(&self, document: &KnowledgeDocument) -> Result<KnowledgeDocument, AppError>;
    async fn update_status(
        &self,
        uuid: Uuid,
        status: &str,
        chunk_count: i32,
        error_message: Option<&str>,
    ) -> Result<(), AppError>;
    async fn soft_delete(&self, uuid: Uuid, deleted_by: &str) -> Result<(), AppError>;
    async fn count_by_collection(&self, collection_uuid: Uuid) -> Result<i64, AppError>;
}
