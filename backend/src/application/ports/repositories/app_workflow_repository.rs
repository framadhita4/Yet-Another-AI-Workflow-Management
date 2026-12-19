use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::app_workflow::AppWorkflow;

#[async_trait]
pub trait AppWorkflowRepository: Send + Sync {
    async fn list_by_app(&self, app_uuid: Uuid) -> Result<Vec<AppWorkflow>, AppError>;
    async fn get_by_uuid(
        &self,
        app_uuid: Uuid,
        workflow_uuid: Uuid,
    ) -> Result<Option<AppWorkflow>, AppError>;
    async fn insert(&self, workflow: &AppWorkflow) -> Result<AppWorkflow, AppError>;
    async fn update(&self, workflow: &AppWorkflow) -> Result<(), AppError>;
    async fn soft_delete(
        &self,
        app_uuid: Uuid,
        workflow_uuid: Uuid,
        deleted_by: &str,
    ) -> Result<(), AppError>;
}
