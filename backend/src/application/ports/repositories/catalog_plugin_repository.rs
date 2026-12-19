use async_trait::async_trait;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::catalog_plugin::CatalogPlugin;
use crate::domain::entities::catalog_plugin_version::CatalogPluginVersion;

#[async_trait]
pub trait CatalogPluginRepository: Send + Sync {
    async fn list(
        &self,
        plugin_type: Option<&str>,
        category: Option<&str>,
    ) -> Result<Vec<CatalogPlugin>, AppError>;

    async fn get_by_slug(&self, slug: &str) -> Result<Option<CatalogPlugin>, AppError>;

    async fn get_version(
        &self,
        plugin_slug: &str,
        version: &str,
    ) -> Result<Option<CatalogPluginVersion>, AppError>;

    async fn upsert_plugin(&self, plugin: &CatalogPlugin) -> Result<CatalogPlugin, AppError>;

    async fn upsert_version(
        &self,
        version: &CatalogPluginVersion,
    ) -> Result<CatalogPluginVersion, AppError>;

    async fn set_current_version(
        &self,
        plugin_slug: &str,
        version: &str,
        updated_by: &str,
    ) -> Result<(), AppError>;
}
