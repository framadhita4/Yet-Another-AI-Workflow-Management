use async_trait::async_trait;
use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::application::errors::app_error::AppError;

/// JWT claims for plugin reverse calls (LLM proxy) and process env.
#[derive(Debug, Clone)]
pub struct PluginRuntimeTokenClaims {
    pub user_uuid: Uuid,
    pub email: String,
    pub plugin_slug: String,
    pub expires_at: DateTime<Utc>,
}

#[async_trait]
pub trait PluginRuntimeTokenService: Send + Sync {
    async fn issue(
        &self,
        user_uuid: Uuid,
        email: &str,
        plugin_slug: &str,
    ) -> Result<String, AppError>;

    async fn verify(&self, token: &str) -> Result<PluginRuntimeTokenClaims, AppError>;
}
