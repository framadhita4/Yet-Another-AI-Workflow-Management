use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::documents::dto::document_dto::KnowledgeDocumentDto;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;

pub struct ListDocumentsQuery {
    pub collection_uuid: Uuid,
}

impl Query for ListDocumentsQuery {}

pub struct ListDocumentsQueryHandler {
    documents: Arc<dyn KnowledgeDocumentRepository>,
}

impl ListDocumentsQueryHandler {
    pub fn new(documents: Arc<dyn KnowledgeDocumentRepository>) -> Self {
        Self { documents }
    }
}

#[async_trait]
impl QueryHandler<ListDocumentsQuery> for ListDocumentsQueryHandler {
    type Output = Vec<KnowledgeDocumentDto>;

    async fn handle(&self, query: ListDocumentsQuery) -> Result<Self::Output, AppError> {
        let documents = self
            .documents
            .list_by_collection(query.collection_uuid)
            .await?;

        Ok(documents
            .into_iter()
            .map(KnowledgeDocumentDto::from)
            .collect())
    }
}
