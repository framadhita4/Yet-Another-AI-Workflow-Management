use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;

#[async_trait]
pub trait PluginPackageStore: Send + Sync {
    async fn store_package(&self, plugin_uuid: Uuid, bytes: &[u8]) -> Result<String, AppError>;
}
