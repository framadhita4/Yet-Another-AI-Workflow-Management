use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::apps::dto::AppDto;
use crate::application::ports::repositories::app_repository::AppRepository;

pub struct ListAppsQuery {
    pub app_type: Option<String>,
}

impl Query for ListAppsQuery {}

pub struct ListAppsQueryHandler {
    apps: Arc<dyn AppRepository>,
}

impl ListAppsQueryHandler {
    pub fn new(apps: Arc<dyn AppRepository>) -> Self {
        Self { apps }
    }
}

#[async_trait]
impl QueryHandler<ListAppsQuery> for ListAppsQueryHandler {
    type Output = Vec<AppDto>;

    async fn handle(&self, query: ListAppsQuery) -> Result<Self::Output, AppError> {
        let apps = self.apps.list(query.app_type.as_deref()).await?;
        Ok(apps.into_iter().map(AppDto::from).collect())
    }
}
