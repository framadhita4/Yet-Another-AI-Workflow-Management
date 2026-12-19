use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::apps::dto::AppDto;
use crate::application::ports::repositories::app_repository::AppRepository;

pub struct GetAppQuery {
    pub uuid: Uuid,
}

impl Query for GetAppQuery {}

pub struct GetAppQueryHandler {
    apps: Arc<dyn AppRepository>,
}

impl GetAppQueryHandler {
    pub fn new(apps: Arc<dyn AppRepository>) -> Self {
        Self { apps }
    }
}

#[async_trait]
impl QueryHandler<GetAppQuery> for GetAppQueryHandler {
    type Output = AppDto;

    async fn handle(&self, query: GetAppQuery) -> Result<Self::Output, AppError> {
        let app = self
            .apps
            .get_by_uuid(query.uuid)
            .await?
            .ok_or(AppError::NotFound)?;
        Ok(AppDto::from(app))
    }
}
