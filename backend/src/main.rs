use std::net::SocketAddr;

use axum::{extract::DefaultBodyLimit, Router};
use tower_http::{cors::CorsLayer, trace::TraceLayer};

use backend::{
    bootstrap::{config::AppConfig, state::build_state, tracing::init_tracing},
    web::routes::{
        app_routes, auth_routes, docs_routes, internal_routes, knowledge_routes,
        marketplace_routes, plugin_routes, upload_routes, webhook_routes, workflow_routes,
    },
};

#[tokio::main]
async fn main() -> Result<(), anyhow::Error> {
    init_tracing();
    let config = AppConfig::load()?;
    let state = build_state(&config).await?;

    let app: Router = app_routes::router(state.clone())
        .merge(auth_routes::router(state.clone()))
        .merge(plugin_routes::router(state.clone()))
        .merge(marketplace_routes::router(state.clone()))
        .merge(webhook_routes::router(state.clone()))
        .merge(workflow_routes::router(state.clone()))
        .merge(knowledge_routes::router(state.clone()))
        .merge(upload_routes::router(state.clone()))
        .merge(internal_routes::router(state))
        .merge(docs_routes::router())
        .layer(DefaultBodyLimit::max(100 * 1024 * 1024))
        .layer(CorsLayer::permissive())
        .layer(TraceLayer::new_for_http());

    let addr: SocketAddr = format!("{}:{}", config.host, config.port).parse()?;
    let listener = tokio::net::TcpListener::bind(addr).await?;
    tracing::info!("listening on {}", listener.local_addr()?);

    axum::serve(listener, app).await?;
    Ok(())
}
