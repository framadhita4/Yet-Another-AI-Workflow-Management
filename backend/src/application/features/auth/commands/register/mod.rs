use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;
use validator::Validate;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::auth::dto::auth_response_dto::AuthResponseDto;
use crate::application::features::auth::refresh_tokens::generate_refresh_token_pair;
use crate::application::ports::repositories::refresh_token_repository::RefreshTokenRepository;
use crate::application::ports::repositories::user_repository::UserRepository;
use crate::application::ports::services::password_hasher::PasswordHasher;
use crate::application::ports::services::token_service::TokenService;
use crate::domain::entities::user::User;

fn validate_username(username: &str) -> Result<(), validator::ValidationError> {
    let trimmed = username.trim();
    if trimmed.len() < 3 || trimmed.len() > 32 {
        return Err(validator::ValidationError::new("username_length"));
    }
    if !trimmed
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-')
    {
        return Err(validator::ValidationError::new("username_charset"));
    }
    Ok(())
}

#[derive(Debug, Clone, Validate)]
pub struct RegisterCommand {
    #[validate(email)]
    pub email: String,

    #[validate(custom(function = "validate_username"))]
    pub username: String,

    #[validate(length(min = 8))]
    pub password: String,

    #[validate(length(min = 1))]
    pub name: String,

    #[validate(length(min = 1))]
    pub created_by: String,
}

impl Command for RegisterCommand {}

pub struct RegisterCommandHandler<U, H, R, T>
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

impl<U, H, R, T> RegisterCommandHandler<U, H, R, T>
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
impl<U, H, R, T> CommandHandler<RegisterCommand> for RegisterCommandHandler<U, H, R, T>
where
    U: UserRepository,
    H: PasswordHasher,
    R: RefreshTokenRepository,
    T: TokenService,
{
    type Output = AuthResponseDto;

    async fn handle(&self, command: RegisterCommand) -> Result<AuthResponseDto, AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        if self.users.find_by_email(&command.email).await?.is_some() {
            return Err(AppError::Conflict("email already registered".into()));
        }

        if self
            .users
            .find_by_username(&command.username)
            .await?
            .is_some()
        {
            return Err(AppError::Conflict("username already taken".into()));
        }

        let password_hash = self.hasher.hash(&command.password).await?;
        let user = User::new(
            Uuid::new_v4(),
            command.email,
            command.username,
            Some(password_hash),
            None,
            command.name,
            command.created_by,
        )?;

        let user = self.users.create(&user).await?;
        let token = self.tokens.generate(user.uuid, &user.email).await?;
        let refresh_token =
            generate_refresh_token_pair(&*self.refresh_tokens, user.uuid, self.refresh_token_days)
                .await?;

        Ok(AuthResponseDto::new(token, refresh_token, true, user))
    }
}
