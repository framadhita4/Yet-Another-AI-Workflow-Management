use std::sync::Arc;

use axum::{extract::State, http::StatusCode, Json};
use serde::Deserialize;

use crate::application::cqrs::{CommandHandler, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::auth::commands::google_login::{
    GoogleLoginCommand, GoogleLoginCommandHandler,
};
use crate::application::features::auth::commands::login::{
    LoginCommand, LoginCommandHandlerWithRefresh,
};
use crate::application::features::auth::commands::logout::{LogoutCommand, LogoutCommandHandler};
use crate::application::features::auth::commands::refresh_token::{
    RefreshTokenCommand, RefreshTokenCommandHandler,
};
use crate::application::features::auth::commands::register::{
    RegisterCommand, RegisterCommandHandler,
};
use crate::application::features::auth::commands::update_me::{
    UpdateMeCommand, UpdateMeCommandHandler,
};
use crate::application::features::auth::dto::auth_response_dto::AuthResponseDto;
use crate::application::features::auth::dto::user_dto::UserDto;
use crate::application::features::auth::queries::get_me::{GetMeQuery, GetMeQueryHandler};
use crate::web::middleware::auth_middleware::AuthUser;
use crate::web::state::AppState;

#[derive(Debug, Deserialize)]
pub(crate) struct RegisterRequest {
    email: String,
    username: String,
    password: String,
    name: String,
}

pub async fn register(
    State(state): State<Arc<AppState>>,
    Json(req): Json<RegisterRequest>,
) -> Result<Json<AuthResponseDto>, AppError> {
    let cmd = RegisterCommand {
        email: req.email.clone(),
        username: req.username,
        password: req.password,
        name: req.name,
        created_by: req.email,
    };
    let handler = RegisterCommandHandler::new(
        state.users.clone(),
        state.hasher.clone(),
        state.refresh_tokens.clone(),
        state.tokens.clone(),
        state.refresh_token_days,
    );
    handler.handle(cmd).await.map(Json)
}

#[derive(Debug, Deserialize)]
pub(crate) struct LoginRequest {
    email: String,
    password: String,
}

pub async fn login(
    State(state): State<Arc<AppState>>,
    Json(req): Json<LoginRequest>,
) -> Result<Json<AuthResponseDto>, AppError> {
    let cmd = LoginCommand {
        email: req.email,
        password: req.password,
    };
    let handler = LoginCommandHandlerWithRefresh::new(
        state.users.clone(),
        state.hasher.clone(),
        state.refresh_tokens.clone(),
        state.tokens.clone(),
        state.refresh_token_days,
    );
    handler.handle(cmd).await.map(Json)
}

#[derive(Debug, Deserialize)]
pub(crate) struct GoogleLoginRequest {
    code: String,
    redirect_uri: Option<String>,
}

pub async fn google_login(
    State(state): State<Arc<AppState>>,
    Json(req): Json<GoogleLoginRequest>,
) -> Result<Json<AuthResponseDto>, AppError> {
    let cmd = GoogleLoginCommand {
        code: req.code,
        redirect_uri: req.redirect_uri,
    };
    let handler = GoogleLoginCommandHandler::new(
        state.users.clone(),
        state.google.clone(),
        state.refresh_tokens.clone(),
        state.tokens.clone(),
        state.refresh_token_days,
    );
    handler.handle(cmd).await.map(Json)
}

#[derive(Debug, Deserialize)]
pub(crate) struct RefreshRequest {
    refresh_token: String,
}

pub async fn refresh(
    State(state): State<Arc<AppState>>,
    Json(req): Json<RefreshRequest>,
) -> Result<Json<AuthResponseDto>, AppError> {
    let cmd = RefreshTokenCommand {
        refresh_token: req.refresh_token,
    };
    let handler = RefreshTokenCommandHandler::new(
        state.users.clone(),
        state.refresh_tokens.clone(),
        state.tokens.clone(),
        state.refresh_token_days,
    );
    handler.handle(cmd).await.map(Json)
}

pub async fn logout(
    State(state): State<Arc<AppState>>,
    Json(req): Json<RefreshRequest>,
) -> Result<StatusCode, AppError> {
    let cmd = LogoutCommand {
        refresh_token: req.refresh_token,
    };
    let handler = LogoutCommandHandler::new(state.refresh_tokens.clone());
    handler.handle(cmd).await.map(|_| StatusCode::NO_CONTENT)
}

pub async fn me(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
) -> Result<Json<UserDto>, AppError> {
    let query = GetMeQuery {
        user_uuid: user.claims.user_uuid,
    };
    let handler = GetMeQueryHandler::new(state.users.clone());
    handler.handle(query).await.map(Json)
}

#[derive(Debug, Deserialize)]
pub(crate) struct UpdateMeRequest {
    username: String,
}

pub async fn update_me(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Json(req): Json<UpdateMeRequest>,
) -> Result<Json<UserDto>, AppError> {
    let cmd = UpdateMeCommand {
        user_uuid: user.claims.user_uuid,
        username: req.username,
    };
    let handler = UpdateMeCommandHandler::new(state.users.clone());
    handler.handle(cmd).await.map(Json)
}
