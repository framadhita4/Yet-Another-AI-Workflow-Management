use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::plugin::{AutoUpdateMode, InstallStatus, Plugin};

#[async_trait]
pub trait PluginRepository: Send + Sync {
    async fn list(
        &self,
        plugin_type: Option<&str>,
        category: Option<&str>,
        enabled: Option<&bool>,
    ) -> Result<Vec<Plugin>, AppError>;
    async fn get_by_uuid(&self, uuid: Uuid) -> Result<Option<Plugin>, AppError>;
    async fn get_by_slug(&self, slug: &str) -> Result<Option<Plugin>, AppError>;
    async fn insert(&self, plugin: &Plugin) -> Result<Plugin, AppError>;
    async fn set_enabled(&self, uuid: Uuid, is_enabled: bool) -> Result<(), AppError>;
    async fn soft_delete(&self, uuid: Uuid) -> Result<(), AppError>;
    async fn exists_by_slug(&self, slug: &str) -> Result<bool, AppError>;
    async fn update_package_path(&self, uuid: Uuid, package_path: &str) -> Result<(), AppError>;

    async fn update_install_state(
        &self,
        uuid: Uuid,
        pinned_version: &str,
        manifest_json: &str,
        install_status: InstallStatus,
        auto_update_mode: Option<AutoUpdateMode>,
        last_error: Option<&str>,
        updated_by: &str,
    ) -> Result<Plugin, AppError>;
}
