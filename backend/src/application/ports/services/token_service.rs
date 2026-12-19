use async_trait::async_trait;
use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::application::errors::app_error::AppError;

#[derive(Debug, Clone)]
pub struct AuthClaims {
    pub user_uuid: Uuid,
    pub email: String,
    pub expires_at: DateTime<Utc>,
}

#[async_trait]
pub trait TokenService: Send + Sync {
    async fn generate(&self, user_uuid: Uuid, email: &str) -> Result<String, AppError>;
    async fn verify(&self, token: &str) -> Result<AuthClaims, AppError>;
}
