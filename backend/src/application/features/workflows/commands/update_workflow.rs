use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::workflows::dto::{AppWorkflowDto, UpdateWorkflowRequestDto};
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;

pub struct UpdateWorkflowCommand {
    pub app_uuid: Uuid,
    pub workflow_uuid: Uuid,
    pub request: UpdateWorkflowRequestDto,
    pub updated_by: String,
}

impl Command for UpdateWorkflowCommand {}

pub struct UpdateWorkflowCommandHandler {
    workflows: Arc<dyn AppWorkflowRepository>,
}

impl UpdateWorkflowCommandHandler {
    pub fn new(workflows: Arc<dyn AppWorkflowRepository>) -> Self {
        Self { workflows }
    }
}

#[async_trait]
impl CommandHandler<UpdateWorkflowCommand> for UpdateWorkflowCommandHandler {
    type Output = AppWorkflowDto;

    async fn handle(&self, command: UpdateWorkflowCommand) -> Result<Self::Output, AppError> {
        let mut workflow = self
            .workflows
            .get_by_uuid(command.app_uuid, command.workflow_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let nodes_str = command
            .request
            .nodes
            .map(|v| serde_json::to_string(&v))
            .transpose()
            .map_err(|e| AppError::Validation(format!("invalid nodes: {e}")))?;

        let edges_str = command
            .request
            .edges
            .map(|v| serde_json::to_string(&v))
            .transpose()
            .map_err(|e| AppError::Validation(format!("invalid edges: {e}")))?;

        workflow
            .update(
                command.request.name,
                command.request.description,
                command.request.icon,
                nodes_str,
                edges_str,
                &command.updated_by,
            )
            .map_err(AppError::Domain)?;

        self.workflows.update(&workflow).await?;
        Ok(AppWorkflowDto::from_entity(workflow))
    }
}
