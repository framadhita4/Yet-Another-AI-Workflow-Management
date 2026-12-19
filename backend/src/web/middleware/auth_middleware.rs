use axum::{
    extract::FromRequestParts,
    http::{request::Parts, HeaderMap, StatusCode},
};

use crate::application::ports::services::token_service::AuthClaims;
use crate::application::ports::services::token_service::TokenService;
use crate::web::state::AppState;

#[derive(Debug, Clone)]
pub struct AuthUser {
    pub claims: AuthClaims,
}

fn bearer_token(headers: &HeaderMap) -> Option<&str> {
    let value = headers
        .get(axum::http::header::AUTHORIZATION)?
        .to_str()
        .ok()?;
    value
        .strip_prefix("Bearer ")
        .or_else(|| value.strip_prefix("bearer "))
}

impl FromRequestParts<std::sync::Arc<AppState>> for AuthUser {
    type Rejection = (StatusCode, &'static str);

    async fn from_request_parts(
        parts: &mut Parts,
        state: &std::sync::Arc<AppState>,
    ) -> Result<Self, Self::Rejection> {
        let token =
            bearer_token(&parts.headers).ok_or((StatusCode::UNAUTHORIZED, "missing token"))?;
        let claims = state
            .tokens
            .verify(token)
            .await
            .map_err(|_| (StatusCode::UNAUTHORIZED, "invalid token"))?;
        Ok(Self { claims })
    }
}
