use std::sync::Arc;
use async_trait::async_trait;
use uuid::Uuid;
use chrono::Utc;

use crate::application::cqrs::{CommandHandler};
use crate::application::errors::AppError;
use crate::domain::repositories::{EntityNameRepository};
use super::SoftDelete{EntityName}Command;

/// Template: replace `{EntityName}` with the actual entity name (PascalCase).
pub struct SoftDelete{EntityName}CommandHandler {
    repo: Arc<dyn {EntityName}Repository + Send + Sync>,
}

impl SoftDelete{EntityName}CommandHandler {
    pub fn new(repo: Arc<dyn {EntityName}Repository + Send + Sync>) -> Self {
        Self { repo }
    }
}

#[async_trait]
impl CommandHandler<SoftDelete{EntityName}Command> for SoftDelete{EntityName}CommandHandler {
    type Output = bool;

    async fn handle(&self, command: SoftDelete{EntityName}Command) -> Result<bool, AppError> {
        let mut entity = self
            .repo
            .find_by_uuid(command.uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        entity.soft_delete(&command.deleted_by);
        self.repo.update(&entity).await?;
        Ok(true)
    }
}
