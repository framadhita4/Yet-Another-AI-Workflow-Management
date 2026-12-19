use std::sync::Arc;

use async_trait::async_trait;
use chrono::Utc;
use uuid::Uuid;
use validator::Validate;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::auth::dto::auth_response_dto::AuthResponseDto;
use crate::application::features::auth::refresh_tokens::generate_refresh_token_pair;
use crate::application::ports::external::google_token_verifier::GoogleTokenVerifier;
use crate::application::ports::repositories::refresh_token_repository::RefreshTokenRepository;
use crate::application::ports::repositories::user_repository::UserRepository;
use crate::application::ports::services::token_service::TokenService;
use crate::domain::entities::user::User;

#[derive(Debug, Clone, Validate)]
pub struct GoogleLoginCommand {
    #[validate(length(min = 1))]
    pub code: String,
    pub redirect_uri: Option<String>,
}

impl Command for GoogleLoginCommand {}

pub struct GoogleLoginCommandHandler<U, G, R, T>
where
    U: UserRepository,
    G: GoogleTokenVerifier,
    R: RefreshTokenRepository,
    T: TokenService,
{
    users: Arc<U>,
    google: Arc<G>,
    refresh_tokens: Arc<R>,
    tokens: Arc<T>,
    refresh_token_days: i64,
}

impl<U, G, R, T> GoogleLoginCommandHandler<U, G, R, T>
where
    U: UserRepository,
    G: GoogleTokenVerifier,
    R: RefreshTokenRepository,
    T: TokenService,
{
    pub fn new(
        users: Arc<U>,
        google: Arc<G>,
        refresh_tokens: Arc<R>,
        tokens: Arc<T>,
        refresh_token_days: i64,
    ) -> Self {
        Self {
            users,
            google,
            refresh_tokens,
            tokens,
            refresh_token_days,
        }
    }
}

#[async_trait]
impl<U, G, R, T> CommandHandler<GoogleLoginCommand> for GoogleLoginCommandHandler<U, G, R, T>
where
    U: UserRepository,
    G: GoogleTokenVerifier,
    R: RefreshTokenRepository,
    T: TokenService,
{
    type Output = AuthResponseDto;

    async fn handle(&self, command: GoogleLoginCommand) -> Result<AuthResponseDto, AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        let redirect_uri = command.redirect_uri.as_deref().unwrap_or("postmessage");
        let profile = self
            .google
            .exchange_code(&command.code, redirect_uri)
            .await?;

        if let Some(user) = self.users.find_by_google_id(&profile.sub).await? {
            if user.is_deleted() {
                return Err(AppError::Unauthorized);
            }
            let token = self.tokens.generate(user.uuid, &user.email).await?;
            let refresh_token = generate_refresh_token_pair(
                &*self.refresh_tokens,
                user.uuid,
                self.refresh_token_days,
            )
            .await?;
            return Ok(AuthResponseDto::new(token, refresh_token, false, user));
        }

        if let Some(mut user) = self.users.find_by_email(&profile.email).await? {
            if user.is_deleted() {
                return Err(AppError::Unauthorized);
            }

            user.google_id = Some(profile.sub);
            user.audit.updated_at = Some(Utc::now());
            user.audit.updated_by = Some(user.email.clone());
            self.users.update(&user).await?;

            let token = self.tokens.generate(user.uuid, &user.email).await?;
            let refresh_token = generate_refresh_token_pair(
                &*self.refresh_tokens,
                user.uuid,
                self.refresh_token_days,
            )
            .await?;
            return Ok(AuthResponseDto::new(token, refresh_token, false, user));
        }

        let base = generate_username_base(&profile.email);
        let username = self.generate_unique_username(&base).await?;
        let name = profile
            .name
            .clone()
            .unwrap_or_else(|| base.clone().replace('.', " "));

        let user = User::new(
            Uuid::new_v4(),
            profile.email,
            username,
            None,
            Some(profile.sub),
            name,
            "google".into(),
        )?;

        let user = self.users.create(&user).await?;
        let token = self.tokens.generate(user.uuid, &user.email).await?;
        let refresh_token =
            generate_refresh_token_pair(&*self.refresh_tokens, user.uuid, self.refresh_token_days)
                .await?;
        Ok(AuthResponseDto::new(token, refresh_token, true, user))
    }
}

impl<U, G, R, T> GoogleLoginCommandHandler<U, G, R, T>
where
    U: UserRepository,
    G: GoogleTokenVerifier,
    R: RefreshTokenRepository,
    T: TokenService,
{
    async fn generate_unique_username(&self, base: &str) -> Result<String, AppError> {
        let base = base.trim();
        if self.users.find_by_username(base).await?.is_none() {
            return Ok(base.to_string());
        }

        for i in 1..10_000 {
            let candidate = format!("{base}{i}");
            if self.users.find_by_username(&candidate).await?.is_none() {
                return Ok(candidate);
            }
        }

        Err(AppError::Conflict(
            "unable to allocate unique username".into(),
        ))
    }
}

fn generate_username_base(email: &str) -> String {
    let local = email.split('@').next().unwrap_or("user");
    let mut out = String::new();
    for c in local.chars() {
        if c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-' {
            out.push(c.to_ascii_lowercase());
        }
    }
    if out.len() < 3 {
        "user".into()
    } else {
        out.chars().take(32).collect()
    }
}
