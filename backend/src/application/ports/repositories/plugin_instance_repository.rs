use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::plugin_instance::{InstanceStatus, PluginInstance};

#[async_trait]
pub trait PluginInstanceRepository: Send + Sync {
    async fn get_by_plugin_uuid(
        &self,
        plugin_uuid: Uuid,
    ) -> Result<Option<PluginInstance>, AppError>;
    async fn upsert_status(
        &self,
        plugin_uuid: Uuid,
        status: &InstanceStatus,
        pid: Option<i32>,
        port: Option<i32>,
    ) -> Result<PluginInstance, AppError>;
    async fn update_heartbeat(&self, plugin_uuid: Uuid) -> Result<(), AppError>;
    async fn soft_delete_by_plugin(&self, plugin_uuid: Uuid) -> Result<(), AppError>;
}
