use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::knowledge_collection::KnowledgeCollection;

#[async_trait]
pub trait KnowledgeCollectionRepository: Send + Sync {
    async fn list(&self) -> Result<Vec<KnowledgeCollection>, AppError>;
    async fn get_by_uuid(&self, uuid: Uuid) -> Result<Option<KnowledgeCollection>, AppError>;
    async fn insert(&self, collection: &KnowledgeCollection) -> Result<KnowledgeCollection, AppError>;
    async fn update(&self, collection: &KnowledgeCollection) -> Result<(), AppError>;
    async fn soft_delete(&self, uuid: Uuid, deleted_by: &str) -> Result<(), AppError>;
}
