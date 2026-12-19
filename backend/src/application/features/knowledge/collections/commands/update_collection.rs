use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::collections::dto::collection_dto::{
    KnowledgeCollectionDto, UpdateCollectionRequestDto,
};
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;

pub struct UpdateCollectionCommand {
    pub uuid: Uuid,
    pub request: UpdateCollectionRequestDto,
    pub updated_by: String,
}

impl Command for UpdateCollectionCommand {}

pub struct UpdateCollectionCommandHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
    documents: Arc<dyn KnowledgeDocumentRepository>,
}

impl UpdateCollectionCommandHandler {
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
impl CommandHandler<UpdateCollectionCommand> for UpdateCollectionCommandHandler {
    type Output = KnowledgeCollectionDto;

    async fn handle(&self, command: UpdateCollectionCommand) -> Result<Self::Output, AppError> {
        let mut collection = self
            .collections
            .get_by_uuid(command.uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let rag_config_str = command
            .request
            .rag_config
            .map(|v| serde_json::to_string(&v))
            .transpose()
            .map_err(|e| AppError::Validation(format!("invalid rag_config: {e}")))?;

        collection
            .update(
                command.request.name,
                command.request.description,
                rag_config_str,
                &command.updated_by,
            )
            .map_err(AppError::Domain)?;

        self.collections.update(&collection).await?;

        let doc_count = self.documents.count_by_collection(command.uuid).await?;
        Ok(KnowledgeCollectionDto::from_entity(collection, doc_count))
    }
}
