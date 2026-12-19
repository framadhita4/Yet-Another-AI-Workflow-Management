use std::sync::Arc;

use async_trait::async_trait;
use hex::ToHex;
use sha2::{Digest, Sha256};
use validator::Validate;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::refresh_token_repository::RefreshTokenRepository;

#[derive(Debug, Clone, Validate)]
pub struct LogoutCommand {
    #[validate(length(min = 1))]
    pub refresh_token: String,
}

impl Command for LogoutCommand {}

pub struct LogoutCommandHandler<R>
where
    R: RefreshTokenRepository,
{
    refresh_tokens: Arc<R>,
}

impl<R> LogoutCommandHandler<R>
where
    R: RefreshTokenRepository,
{
    pub fn new(refresh_tokens: Arc<R>) -> Self {
        Self { refresh_tokens }
    }
}

#[async_trait]
impl<R> CommandHandler<LogoutCommand> for LogoutCommandHandler<R>
where
    R: RefreshTokenRepository,
{
    type Output = ();

    async fn handle(&self, command: LogoutCommand) -> Result<(), AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        let mut hasher = Sha256::new();
        hasher.update(command.refresh_token.as_bytes());
        let token_hash = format!("{}", hasher.finalize().encode_hex::<String>());

        if let Some(stored) = self.refresh_tokens.find_active_by_hash(&token_hash).await? {
            self.refresh_tokens.revoke(stored.uuid).await?;
        }

        Ok(())
    }
}
