use std::sync::Arc;

use axum::routing::{get, post};
use axum::Router;

use crate::web::handlers::marketplace_handlers;
use crate::web::state::AppState;

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route(
            "/api/marketplace/plugins",
            get(marketplace_handlers::search_marketplace),
        )
        .route(
            "/api/marketplace/plugins/{slug}",
            get(marketplace_handlers::get_marketplace_plugin),
        )
        .route(
            "/api/marketplace/plugins/{slug}/install",
            post(marketplace_handlers::install_from_marketplace),
        )
        .with_state(state)
}
