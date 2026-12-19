use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;

pub struct DeleteWorkflowCommand {
    pub app_uuid: Uuid,
    pub workflow_uuid: Uuid,
    pub deleted_by: String,
}

impl Command for DeleteWorkflowCommand {}

pub struct DeleteWorkflowCommandHandler {
    workflows: Arc<dyn AppWorkflowRepository>,
}

impl DeleteWorkflowCommandHandler {
    pub fn new(workflows: Arc<dyn AppWorkflowRepository>) -> Self {
        Self { workflows }
    }
}

#[async_trait]
impl CommandHandler<DeleteWorkflowCommand> for DeleteWorkflowCommandHandler {
    type Output = ();

    async fn handle(&self, command: DeleteWorkflowCommand) -> Result<Self::Output, AppError> {
        self.workflows
            .soft_delete(command.app_uuid, command.workflow_uuid, &command.deleted_by)
            .await
    }
}
