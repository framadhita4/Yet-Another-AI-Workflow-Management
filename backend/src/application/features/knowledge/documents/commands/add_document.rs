use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::documents::dto::document_dto::KnowledgeDocumentDto;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;
use crate::domain::entities::knowledge_document::KnowledgeDocument;

pub struct AddDocumentCommand {
    pub collection_uuid: Uuid,
    pub file_name: String,
    pub mime_type: String,
    pub size_bytes: i64,
    pub created_by: String,
}

impl Command for AddDocumentCommand {}

pub struct AddDocumentCommandHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
    documents: Arc<dyn KnowledgeDocumentRepository>,
}

impl AddDocumentCommandHandler {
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
impl CommandHandler<AddDocumentCommand> for AddDocumentCommandHandler {
    type Output = KnowledgeDocumentDto;

    async fn handle(&self, command: AddDocumentCommand) -> Result<Self::Output, AppError> {
        self.collections
            .get_by_uuid(command.collection_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let document = KnowledgeDocument::new(
            command.collection_uuid,
            command.file_name,
            command.mime_type,
            command.size_bytes,
            command.created_by,
        )
        .map_err(AppError::Domain)?;

        let saved = self.documents.insert(&document).await?;
        Ok(KnowledgeDocumentDto::from(saved))
    }
}
