use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::apps::dto::{AppDto, CreateAppRequestDto};
use crate::application::ports::repositories::app_repository::AppRepository;
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;
use crate::domain::entities::app::{App, APP_TYPE_WORKFLOW};
use crate::domain::entities::app_workflow::AppWorkflow;

const DEFAULT_WORKFLOW_NAME: &str = "Main";
const EMPTY_GRAPH_JSON: &str = "[]";

pub struct CreateAppCommand {
    pub request: CreateAppRequestDto,
    pub created_by: String,
}

impl Command for CreateAppCommand {}

pub struct CreateAppCommandHandler {
    apps: Arc<dyn AppRepository>,
    workflows: Arc<dyn AppWorkflowRepository>,
}

impl CreateAppCommandHandler {
    pub fn new(apps: Arc<dyn AppRepository>, workflows: Arc<dyn AppWorkflowRepository>) -> Self {
        Self { apps, workflows }
    }
}

#[async_trait]
impl CommandHandler<CreateAppCommand> for CreateAppCommandHandler {
    type Output = AppDto;

    async fn handle(&self, command: CreateAppCommand) -> Result<Self::Output, AppError> {
        let req = command.request;
        let created_by = command.created_by;

        let icon = req.icon;
        let app = App::new(
            req.name,
            req.description,
            icon.clone(),
            APP_TYPE_WORKFLOW.to_string(),
            created_by.clone(),
        )
        .map_err(AppError::Domain)?;

        let saved = self.apps.insert(&app).await?;

        let mut dto = AppDto::from(saved.clone());

        if saved.app_type == APP_TYPE_WORKFLOW {
            let workflow = AppWorkflow::new(
                saved.uuid,
                DEFAULT_WORKFLOW_NAME.to_string(),
                None,
                icon,
                EMPTY_GRAPH_JSON.to_string(),
                EMPTY_GRAPH_JSON.to_string(),
                created_by,
            )
            .map_err(AppError::Domain)?;

            let saved_workflow = self.workflows.insert(&workflow).await?;
            dto.initial_workflow_uuid = Some(saved_workflow.uuid);
        }


        Ok(dto)
    }
}
