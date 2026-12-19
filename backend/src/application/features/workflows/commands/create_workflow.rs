use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::workflows::dto::{AppWorkflowDto, CreateWorkflowRequestDto};
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;
use crate::domain::entities::app_workflow::AppWorkflow;

pub struct CreateWorkflowCommand {
    pub app_uuid: Uuid,
    pub request: CreateWorkflowRequestDto,
    pub created_by: String,
}

impl Command for CreateWorkflowCommand {}

pub struct CreateWorkflowCommandHandler {
    workflows: Arc<dyn AppWorkflowRepository>,
}

impl CreateWorkflowCommandHandler {
    pub fn new(workflows: Arc<dyn AppWorkflowRepository>) -> Self {
        Self { workflows }
    }
}

#[async_trait]
impl CommandHandler<CreateWorkflowCommand> for CreateWorkflowCommandHandler {
    type Output = AppWorkflowDto;

    async fn handle(&self, command: CreateWorkflowCommand) -> Result<Self::Output, AppError> {
        let req = command.request;

        let nodes_str =
            serde_json::to_string(&req.nodes.unwrap_or(serde_json::Value::Array(vec![])))
                .map_err(|e| AppError::Validation(format!("invalid nodes: {e}")))?;
        let edges_str =
            serde_json::to_string(&req.edges.unwrap_or(serde_json::Value::Array(vec![])))
                .map_err(|e| AppError::Validation(format!("invalid edges: {e}")))?;

        let workflow = AppWorkflow::new(
            command.app_uuid,
            req.name,
            req.description,
            req.icon,
            nodes_str,
            edges_str,
            command.created_by,
        )
        .map_err(AppError::Domain)?;


        let saved = self.workflows.insert(&workflow).await?;
        Ok(AppWorkflowDto::from_entity(saved))
    }
}
