use std::sync::Arc;

use axum::routing::post;
use axum::Router;

use crate::web::handlers::webhook_handlers;
use crate::web::state::AppState;

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route(
            "/api/webhooks/{plugin_uuid}/{token}",
            post(webhook_handlers::plugin_webhook),
        )
        .with_state(state)
}
