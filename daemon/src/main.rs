//! YAWM plugin daemon — see `docs/plugin-system/PLUGIN_YAML.md`.

mod config;
mod debug_tcp;
mod github;
mod handlers;
mod manifest;
mod routes;
mod rpc;
mod state;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "info,yawm_plugin_daemon=info".into()),
        )
        .init();

    let cfg = crate::config::Config::from_env()?;
    let state = crate::state::AppState::new(cfg.data_dir.clone(), cfg.debug_tcp_port);

    if let Some(port) = state.debug_tcp_port {
        let data_dir = cfg.data_dir.clone();
        tokio::spawn(async move {
            if let Err(e) = crate::debug_tcp::run_debug_tcp_listener(port, data_dir).await {
                tracing::error!(?e, "debug tcp");
            }
        });
    }

    let app = crate::routes::router(state);
    let addr = format!("{}:{}", cfg.host, cfg.port);
    let listener = tokio::net::TcpListener::bind(&addr).await?;
    tracing::info!("plugin daemon listening on {addr}");
    axum::serve(listener, app).await?;
    Ok(())
}
