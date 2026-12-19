use std::sync::Arc;

use axum::{
    routing::{get, post},
    Router,
};

use crate::web::handlers::auth_handlers;
use crate::web::state::AppState;

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route("/api/auth/register", post(auth_handlers::register))
        .route("/api/auth/login", post(auth_handlers::login))
        .route("/api/auth/google", post(auth_handlers::google_login))
        .route("/api/auth/me", get(auth_handlers::me))
        .route(
            "/api/auth/me",
            axum::routing::patch(auth_handlers::update_me),
        )
        .route("/api/auth/refresh", post(auth_handlers::refresh))
        .route("/api/auth/logout", post(auth_handlers::logout))
        .with_state(state)
}
