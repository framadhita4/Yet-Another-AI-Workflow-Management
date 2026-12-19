use std::sync::Arc;

use async_trait::async_trait;
use validator::Validate;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::auth::dto::auth_response_dto::AuthResponseDto;
use crate::application::features::auth::refresh_tokens::generate_refresh_token_pair;
use crate::application::ports::repositories::refresh_token_repository::RefreshTokenRepository;
use crate::application::ports::repositories::user_repository::UserRepository;
use crate::application::ports::services::password_hasher::PasswordHasher;
use crate::application::ports::services::token_service::TokenService;

#[derive(Debug, Clone, Validate)]
pub struct LoginCommand {
    #[validate(email)]
    pub email: String,

    #[validate(length(min = 1))]
    pub password: String,
}

impl Command for LoginCommand {}

pub struct LoginCommandHandler<U, H, T>
where
    U: UserRepository,
    H: PasswordHasher,
    T: TokenService,
{
    users: Arc<U>,
    hasher: Arc<H>,
    tokens: Arc<T>,
}

pub struct LoginCommandHandlerWithRefresh<U, H, R, T>
where
    U: UserRepository,
    H: PasswordHasher,
    R: RefreshTokenRepository,
    T: TokenService,
{
    users: Arc<U>,
    hasher: Arc<H>,
    refresh_tokens: Arc<R>,
    tokens: Arc<T>,
    refresh_token_days: i64,
}

impl<U, H, T> LoginCommandHandler<U, H, T>
where
    U: UserRepository,
    H: PasswordHasher,
    T: TokenService,
{
    pub fn new(users: Arc<U>, hasher: Arc<H>, tokens: Arc<T>) -> Self {
        Self {
            users,
            hasher,
            tokens,
        }
    }
}

impl<U, H, R, T> LoginCommandHandlerWithRefresh<U, H, R, T>
where
    U: UserRepository,
    H: PasswordHasher,
    R: RefreshTokenRepository,
    T: TokenService,
{
    pub fn new(
        users: Arc<U>,
        hasher: Arc<H>,
        refresh_tokens: Arc<R>,
        tokens: Arc<T>,
        refresh_token_days: i64,
    ) -> Self {
        Self {
            users,
            hasher,
            refresh_tokens,
            tokens,
            refresh_token_days,
        }
    }
}

#[async_trait]
impl<U, H, T> CommandHandler<LoginCommand> for LoginCommandHandler<U, H, T>
where
    U: UserRepository,
    H: PasswordHasher,
    T: TokenService,
{
    type Output = AuthResponseDto;

    async fn handle(&self, command: LoginCommand) -> Result<AuthResponseDto, AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        let user = self
            .users
            .find_by_email(&command.email)
            .await?
            .ok_or(AppError::Unauthorized)?;

        if user.is_deleted() {
            return Err(AppError::Unauthorized);
        }

        let password_hash = user
            .password_hash
            .as_deref()
            .ok_or(AppError::Unauthorized)?;

        let ok = self.hasher.verify(&command.password, password_hash).await?;
        if !ok {
            return Err(AppError::Unauthorized);
        }

        let token = self.tokens.generate(user.uuid, &user.email).await?;
        Ok(AuthResponseDto::new(token, "".into(), false, user))
    }
}

#[async_trait]
impl<U, H, R, T> CommandHandler<LoginCommand> for LoginCommandHandlerWithRefresh<U, H, R, T>
where
    U: UserRepository,
    H: PasswordHasher,
    R: RefreshTokenRepository,
    T: TokenService,
{
    type Output = AuthResponseDto;

    async fn handle(&self, command: LoginCommand) -> Result<AuthResponseDto, AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        let user = self
            .users
            .find_by_email(&command.email)
            .await?
            .ok_or(AppError::Unauthorized)?;

        if user.is_deleted() {
            return Err(AppError::Unauthorized);
        }

        let password_hash = user
            .password_hash
            .as_deref()
            .ok_or(AppError::Unauthorized)?;

        let ok = self.hasher.verify(&command.password, password_hash).await?;
        if !ok {
            return Err(AppError::Unauthorized);
        }

        let token = self.tokens.generate(user.uuid, &user.email).await?;
        let refresh_token =
            generate_refresh_token_pair(&*self.refresh_tokens, user.uuid, self.refresh_token_days)
                .await?;

        Ok(AuthResponseDto::new(token, refresh_token, false, user))
    }
}
