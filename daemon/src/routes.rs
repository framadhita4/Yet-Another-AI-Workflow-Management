use axum::{
    routing::{delete, get, post},
    Router,
};

use crate::{handlers, state::AppState};

pub(crate) fn router(state: AppState) -> Router {
    Router::new()
        .route("/plugins/install", post(handlers::install))
        .route("/plugins/{id}/start", post(handlers::start))
        .route("/plugins/{id}/stop", post(handlers::stop))
        .route("/plugins/{id}/execute", post(handlers::execute))
        .route("/plugins/{id}/status", get(handlers::status))
        .route("/plugins/{id}/webhook", post(handlers::webhook))
        .route("/plugins/{id}", delete(handlers::uninstall))
        .with_state(state)
}
