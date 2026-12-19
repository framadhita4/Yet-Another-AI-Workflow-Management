use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::apps::dto::{AppDto, UpdateAppRequestDto};
use crate::application::ports::repositories::app_repository::AppRepository;
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;

pub struct UpdateAppCommand {
    pub app_uuid: Uuid,
    pub request: UpdateAppRequestDto,
    pub updated_by: String,
}

impl Command for UpdateAppCommand {}

pub struct UpdateAppCommandHandler {
    apps: Arc<dyn AppRepository>,
    workflows: Arc<dyn AppWorkflowRepository>,
}

impl UpdateAppCommandHandler {
    pub fn new(apps: Arc<dyn AppRepository>, workflows: Arc<dyn AppWorkflowRepository>) -> Self {
        Self { apps, workflows }
    }
}

#[async_trait]
impl CommandHandler<UpdateAppCommand> for UpdateAppCommandHandler {
    type Output = AppDto;

    async fn handle(&self, command: UpdateAppCommand) -> Result<Self::Output, AppError> {
        let mut app = self
            .apps
            .get_by_uuid(command.app_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let req = command.request;
        let updated_by = command.updated_by;

        app.update(
            req.name.clone(),
            req.description.clone(),
            req.icon.clone(),
            &updated_by,
        )
        .map_err(AppError::Domain)?;

        self.apps.update(&app).await?;

        // Synchronize main workflow metadata if it exists
        if let Ok(workflow_list) = self.workflows.list_by_app(command.app_uuid).await {
            if let Some(mut main_wf) = workflow_list.into_iter().next() {
                let _ =
                    main_wf.update(req.name, req.description, req.icon, None, None, &updated_by);
                let _ = self.workflows.update(&main_wf).await;
            }
        }

        Ok(AppDto::from(app))
    }
}
