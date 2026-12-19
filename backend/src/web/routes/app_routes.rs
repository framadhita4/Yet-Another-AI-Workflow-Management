use std::sync::Arc;

use axum::{routing::get, Router};

use crate::web::handlers::app_handlers;
use crate::web::state::AppState;

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route(
            "/api/apps",
            get(app_handlers::list_apps).post(app_handlers::create_app),
        )
        .route(
            "/api/apps/{app_id}",
            get(app_handlers::get_app).put(app_handlers::update_app),
        )
        .with_state(state)
}
