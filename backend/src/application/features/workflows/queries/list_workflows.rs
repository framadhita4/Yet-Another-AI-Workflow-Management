use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::workflows::dto::AppWorkflowDto;
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;

pub struct ListWorkflowsQuery {
    pub app_uuid: Uuid,
}

impl Query for ListWorkflowsQuery {}

pub struct ListWorkflowsQueryHandler {
    workflows: Arc<dyn AppWorkflowRepository>,
}

impl ListWorkflowsQueryHandler {
    pub fn new(workflows: Arc<dyn AppWorkflowRepository>) -> Self {
        Self { workflows }
    }
}

#[async_trait]
impl QueryHandler<ListWorkflowsQuery> for ListWorkflowsQueryHandler {
    type Output = Vec<AppWorkflowDto>;

    async fn handle(&self, query: ListWorkflowsQuery) -> Result<Self::Output, AppError> {
        let workflows = self.workflows.list_by_app(query.app_uuid).await?;
        Ok(workflows
            .into_iter()
            .map(AppWorkflowDto::from_entity)
            .collect())
    }
}
