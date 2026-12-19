use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::domain::entities::refresh_token::RefreshToken;

#[async_trait]
pub trait RefreshTokenRepository: Send + Sync {
    async fn create(
        &self,
        user_uuid: Uuid,
        token_hash: String,
        expires_at: chrono::DateTime<chrono::Utc>,
    ) -> Result<RefreshToken, AppError>;

    async fn find_active_by_hash(&self, token_hash: &str)
        -> Result<Option<RefreshToken>, AppError>;

    async fn revoke(&self, uuid: Uuid) -> Result<(), AppError>;

    async fn revoke_all_for_user(&self, user_uuid: Uuid) -> Result<u64, AppError>;
}
