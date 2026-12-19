use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::collections::dto::collection_dto::KnowledgeCollectionDto;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;

pub struct GetCollectionQuery {
    pub uuid: Uuid,
}

impl Query for GetCollectionQuery {}

pub struct GetCollectionQueryHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
    documents: Arc<dyn KnowledgeDocumentRepository>,
}

impl GetCollectionQueryHandler {
    pub fn new(
        collections: Arc<dyn KnowledgeCollectionRepository>,
        documents: Arc<dyn KnowledgeDocumentRepository>,
    ) -> Self {
        Self {
            collections,
            documents,
        }
    }
}

#[async_trait]
impl QueryHandler<GetCollectionQuery> for GetCollectionQueryHandler {
    type Output = KnowledgeCollectionDto;

    async fn handle(&self, query: GetCollectionQuery) -> Result<Self::Output, AppError> {
        let collection = self
            .collections
            .get_by_uuid(query.uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let doc_count = self.documents.count_by_collection(query.uuid).await?;
        Ok(KnowledgeCollectionDto::from_entity(collection, doc_count))
    }
}
