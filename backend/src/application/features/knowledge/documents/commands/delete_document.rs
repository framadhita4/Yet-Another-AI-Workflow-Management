use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::knowledge_chunk_repository::KnowledgeChunkRepository;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;

pub struct DeleteDocumentCommand {
    pub document_uuid: Uuid,
    pub deleted_by: String,
}

impl Command for DeleteDocumentCommand {}

pub struct DeleteDocumentCommandHandler {
    documents: Arc<dyn KnowledgeDocumentRepository>,
    chunks: Arc<dyn KnowledgeChunkRepository>,
}

impl DeleteDocumentCommandHandler {
    pub fn new(
        documents: Arc<dyn KnowledgeDocumentRepository>,
        chunks: Arc<dyn KnowledgeChunkRepository>,
    ) -> Self {
        Self { documents, chunks }
    }
}

#[async_trait]
impl CommandHandler<DeleteDocumentCommand> for DeleteDocumentCommandHandler {
    type Output = ();

    async fn handle(&self, command: DeleteDocumentCommand) -> Result<Self::Output, AppError> {
        self.chunks
            .delete_by_document(command.document_uuid)
            .await?;
        self.documents
            .soft_delete(command.document_uuid, &command.deleted_by)
            .await?;
        Ok(())
    }
}
