use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::collections::dto::collection_dto::{
    CreateCollectionRequestDto, KnowledgeCollectionDto,
};
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::domain::entities::knowledge_collection::KnowledgeCollection;

pub struct CreateCollectionCommand {
    pub request: CreateCollectionRequestDto,
    pub created_by: String,
}

impl Command for CreateCollectionCommand {}

pub struct CreateCollectionCommandHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
}

impl CreateCollectionCommandHandler {
    pub fn new(collections: Arc<dyn KnowledgeCollectionRepository>) -> Self {
        Self { collections }
    }
}

#[async_trait]
impl CommandHandler<CreateCollectionCommand> for CreateCollectionCommandHandler {
    type Output = KnowledgeCollectionDto;

    async fn handle(&self, command: CreateCollectionCommand) -> Result<Self::Output, AppError> {
        let req = command.request;
        let rag_config_str = serde_json::to_string(&req.rag_config)
            .map_err(|e| AppError::Validation(format!("invalid rag_config: {e}")))?;

        let collection = KnowledgeCollection::new(
            req.name,
            req.description,
            rag_config_str,
            command.created_by,
        )
        .map_err(AppError::Domain)?;

        let saved = self.collections.insert(&collection).await?;
        Ok(KnowledgeCollectionDto::from_entity(saved, 0))
    }
}
