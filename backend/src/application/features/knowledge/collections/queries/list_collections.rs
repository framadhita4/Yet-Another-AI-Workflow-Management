use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::collections::dto::collection_dto::KnowledgeCollectionDto;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;

pub struct ListCollectionsQuery;

impl Query for ListCollectionsQuery {}

pub struct ListCollectionsQueryHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
    documents: Arc<dyn KnowledgeDocumentRepository>,
}

impl ListCollectionsQueryHandler {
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
impl QueryHandler<ListCollectionsQuery> for ListCollectionsQueryHandler {
    type Output = Vec<KnowledgeCollectionDto>;

    async fn handle(&self, _query: ListCollectionsQuery) -> Result<Self::Output, AppError> {
        let collections = self.collections.list().await?;
        let mut results = Vec::with_capacity(collections.len());

        for collection in collections {
            let uuid = collection.uuid;
            let doc_count = self.documents.count_by_collection(uuid).await?;
            results.push(KnowledgeCollectionDto::from_entity(collection, doc_count));
        }

        Ok(results)
    }
}
