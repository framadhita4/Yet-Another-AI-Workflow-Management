use std::sync::Arc;

use async_trait::async_trait;
use chrono::Utc;
use hex::ToHex;
use sha2::{Digest, Sha256};
use validator::Validate;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::auth::dto::auth_response_dto::AuthResponseDto;
use crate::application::features::auth::refresh_tokens::generate_refresh_token_pair;
use crate::application::ports::repositories::refresh_token_repository::RefreshTokenRepository;
use crate::application::ports::repositories::user_repository::UserRepository;
use crate::application::ports::services::token_service::TokenService;

#[derive(Debug, Clone, Validate)]
pub struct RefreshTokenCommand {
    #[validate(length(min = 1))]
    pub refresh_token: String,
}

impl Command for RefreshTokenCommand {}

pub struct RefreshTokenCommandHandler<U, R, T>
where
    U: UserRepository,
    R: RefreshTokenRepository,
    T: TokenService,
{
    users: Arc<U>,
    refresh_tokens: Arc<R>,
    tokens: Arc<T>,
    refresh_token_days: i64,
}

impl<U, R, T> RefreshTokenCommandHandler<U, R, T>
where
    U: UserRepository,
    R: RefreshTokenRepository,
    T: TokenService,
{
    pub fn new(
        users: Arc<U>,
        refresh_tokens: Arc<R>,
        tokens: Arc<T>,
        refresh_token_days: i64,
    ) -> Self {
        Self {
            users,
            refresh_tokens,
            tokens,
            refresh_token_days,
        }
    }
}

#[async_trait]
impl<U, R, T> CommandHandler<RefreshTokenCommand> for RefreshTokenCommandHandler<U, R, T>
where
    U: UserRepository,
    R: RefreshTokenRepository,
    T: TokenService,
{
    type Output = AuthResponseDto;

    async fn handle(&self, command: RefreshTokenCommand) -> Result<AuthResponseDto, AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        let mut hasher = Sha256::new();
        hasher.update(command.refresh_token.as_bytes());
        let token_hash = format!("{}", hasher.finalize().encode_hex::<String>());

        let stored = self
            .refresh_tokens
            .find_active_by_hash(&token_hash)
            .await?
            .ok_or(AppError::Unauthorized)?;

        if stored.expires_at <= Utc::now() {
            return Err(AppError::Unauthorized);
        }

        self.refresh_tokens.revoke(stored.uuid).await?;

        let user = self
            .users
            .find_by_uuid(stored.user_uuid)
            .await?
            .ok_or(AppError::Unauthorized)?;

        if user.is_deleted() {
            return Err(AppError::Unauthorized);
        }

        let token = self.tokens.generate(user.uuid, &user.email).await?;
        let refresh_token =
            generate_refresh_token_pair(&*self.refresh_tokens, user.uuid, self.refresh_token_days)
                .await?;

        Ok(AuthResponseDto::new(token, refresh_token, false, user))
    }
}
