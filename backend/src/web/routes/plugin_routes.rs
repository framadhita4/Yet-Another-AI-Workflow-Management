use std::sync::Arc;

use axum::{
    routing::{get, post, put},
    Router,
};

use crate::web::handlers::plugin_handlers;
use crate::web::state::AppState;

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route("/api/plugins", get(plugin_handlers::list_plugins))
        .route(
            "/api/plugins/install-from-github",
            post(plugin_handlers::install_plugin),
        )
        .route(
            "/api/plugins/install-from-yaml",
            post(plugin_handlers::install_plugin_from_yaml),
        )
        .route(
            "/api/plugins/{plugin_slug}",
            get(plugin_handlers::get_plugin).delete(plugin_handlers::uninstall_plugin),
        )
        .route(
            "/api/plugins/{plugin_slug}/upgrade",
            post(plugin_handlers::upgrade_plugin),
        )
        .route(
            "/api/plugins/{plugin_slug}/enable",
            put(plugin_handlers::enable_plugin),
        )
        .route(
            "/api/plugins/{plugin_slug}/disable",
            put(plugin_handlers::disable_plugin),
        )
        .route(
            "/api/plugins/{plugin_slug}/credentials",
            get(plugin_handlers::list_plugin_credentials),
        )
        .route(
            "/api/plugins/{plugin_slug}/credentials/{credential_name}",
            put(plugin_handlers::upsert_plugin_credential)
                .delete(plugin_handlers::delete_plugin_credential),
        )
        .route(
            "/api/plugins/{plugin_slug}/models",
            get(plugin_handlers::list_plugin_models),
        )
        .route(
            "/api/plugins/{plugin_slug}/webhooks",
            post(crate::web::handlers::plugin_internal_handlers::create_plugin_webhook),
        )
        .with_state(state)
}
