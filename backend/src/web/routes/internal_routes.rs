use std::sync::Arc;

use axum::routing::post;
use axum::Router;

use crate::web::handlers::plugin_internal_handlers;
use crate::web::state::AppState;

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route(
            "/api/internal/plugin-proxy/v1/chat/completions",
            post(plugin_internal_handlers::plugin_llm_proxy),
        )
        .with_state(state)
}
