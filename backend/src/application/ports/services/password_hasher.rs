use async_trait::async_trait;

use crate::application::errors::app_error::AppError;

#[async_trait]
pub trait PasswordHasher: Send + Sync {
    async fn hash(&self, password: &str) -> Result<String, AppError>;
    async fn verify(&self, password: &str, password_hash: &str) -> Result<bool, AppError>;
}
