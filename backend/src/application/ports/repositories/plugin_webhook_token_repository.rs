use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;

#[async_trait]
pub trait PluginWebhookTokenRepository: Send + Sync {
    async fn find_active_by_token(&self, token: &str) -> Result<Option<(Uuid, Uuid)>, AppError>;

    async fn insert_random_token(
        &self,
        plugin_uuid: Uuid,
        user_uuid: Uuid,
    ) -> Result<String, AppError>;
}
