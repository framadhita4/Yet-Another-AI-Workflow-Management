use std::sync::Arc;

use axum::{
    extract::DefaultBodyLimit,
    routing::{get, post},
    Router,
};

use crate::web::handlers::upload_handlers;
use crate::web::state::AppState;

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route("/api/uploads/files", post(upload_handlers::upload_file))
        .route(
            "/api/uploads/files/{file_id}",
            get(upload_handlers::get_uploaded_file),
        )
        .layer(DefaultBodyLimit::max(100 * 1024 * 1024))
        .with_state(state)
}
