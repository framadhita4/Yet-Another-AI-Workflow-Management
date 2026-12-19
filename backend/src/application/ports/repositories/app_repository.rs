use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::app::App;

#[async_trait]
pub trait AppRepository: Send + Sync {
    async fn list(&self, app_type: Option<&str>) -> Result<Vec<App>, AppError>;
    async fn get_by_uuid(&self, uuid: Uuid) -> Result<Option<App>, AppError>;
    async fn insert(&self, app: &App) -> Result<App, AppError>;
    async fn update(&self, app: &App) -> Result<(), AppError>;
}

