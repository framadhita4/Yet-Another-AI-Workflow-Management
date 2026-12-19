use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::plugin_credential::PluginCredential;

#[async_trait]
pub trait PluginCredentialRepository: Send + Sync {
    async fn list_by_user_and_plugin(
        &self,
        user_uuid: Uuid,
        plugin_slug: &str,
    ) -> Result<Vec<PluginCredential>, AppError>;

    async fn list_by_user(&self, user_uuid: Uuid) -> Result<Vec<PluginCredential>, AppError>;

    async fn upsert(
        &self,
        user_uuid: Uuid,
        plugin_slug: &str,
        credential_name: &str,
        encrypted_value: &str,
    ) -> Result<PluginCredential, AppError>;

    async fn soft_delete(
        &self,
        user_uuid: Uuid,
        plugin_slug: &str,
        credential_name: &str,
    ) -> Result<(), AppError>;
}
