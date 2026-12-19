use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::knowledge_chunk_repository::KnowledgeChunkRepository;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;

pub struct DeleteCollectionCommand {
    pub uuid: Uuid,
    pub deleted_by: String,
}

impl Command for DeleteCollectionCommand {}

pub struct DeleteCollectionCommandHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
    chunks: Arc<dyn KnowledgeChunkRepository>,
}

impl DeleteCollectionCommandHandler {
    pub fn new(
        collections: Arc<dyn KnowledgeCollectionRepository>,
        chunks: Arc<dyn KnowledgeChunkRepository>,
    ) -> Self {
        Self {
            collections,
            chunks,
        }
    }
}

#[async_trait]
impl CommandHandler<DeleteCollectionCommand> for DeleteCollectionCommandHandler {
    type Output = ();

    async fn handle(&self, command: DeleteCollectionCommand) -> Result<Self::Output, AppError> {
        self.chunks.delete_by_collection(command.uuid).await?;
        self.collections
            .soft_delete(command.uuid, &command.deleted_by)
            .await?;
        Ok(())
    }
}
