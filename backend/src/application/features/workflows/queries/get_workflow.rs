use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::workflows::dto::AppWorkflowDto;
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;

pub struct GetWorkflowQuery {
    pub app_uuid: Uuid,
    pub workflow_uuid: Uuid,
}

impl Query for GetWorkflowQuery {}

pub struct GetWorkflowQueryHandler {
    workflows: Arc<dyn AppWorkflowRepository>,
}

impl GetWorkflowQueryHandler {
    pub fn new(workflows: Arc<dyn AppWorkflowRepository>) -> Self {
        Self { workflows }
    }
}

#[async_trait]
impl QueryHandler<GetWorkflowQuery> for GetWorkflowQueryHandler {
    type Output = AppWorkflowDto;

    async fn handle(&self, query: GetWorkflowQuery) -> Result<Self::Output, AppError> {
        let workflow = self
            .workflows
            .get_by_uuid(query.app_uuid, query.workflow_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        Ok(AppWorkflowDto::from_entity(workflow))
    }
}
