use argon2::{
    password_hash::{phc::PasswordHash, PasswordHasher as _, PasswordVerifier as _},
    Argon2,
};
use async_trait::async_trait;

use crate::application::errors::app_error::AppError;
use crate::application::ports::services::password_hasher::PasswordHasher;

pub struct Argon2PasswordService {
    argon2: Argon2<'static>,
}

impl Argon2PasswordService {
    pub fn new() -> Self {
        Self {
            argon2: Argon2::default(),
        }
    }
}

#[async_trait]
impl PasswordHasher for Argon2PasswordService {
    async fn hash(&self, password: &str) -> Result<String, AppError> {
        if password.is_empty() {
            return Err(AppError::Validation("password must not be empty".into()));
        }

        let hash = self
            .argon2
            .hash_password(password.as_bytes())
            .map_err(|e| AppError::Infra(anyhow::Error::msg(e.to_string())))?
            .to_string();
        Ok(hash)
    }

    async fn verify(&self, password: &str, password_hash: &str) -> Result<bool, AppError> {
        let parsed = PasswordHash::new(password_hash)
            .map_err(|e| AppError::Infra(anyhow::Error::msg(e.to_string())))?;

        Ok(self
            .argon2
            .verify_password(password.as_bytes(), &parsed)
            .is_ok())
    }
}
