use std::sync::Arc;

use axum::{
    routing::{get, post},
    Router,
};

use crate::{web::handlers::workflow_handlers, web::state::AppState};

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route(
            "/api/apps/{app_id}/workflows",
            get(workflow_handlers::list_workflows).post(workflow_handlers::create_workflow),
        )
        .route(
            "/api/apps/{app_id}/workflows/{workflow_id}",
            get(workflow_handlers::get_workflow)
                .put(workflow_handlers::update_workflow)
                .delete(workflow_handlers::delete_workflow),
        )
        .route(
            "/api/apps/{app_id}/workflows/execute",
            post(workflow_handlers::execute_workflow),
        )
        .with_state(state)
}
