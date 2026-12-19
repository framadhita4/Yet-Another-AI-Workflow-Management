use std::sync::Arc;

use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use serde::Deserialize;

use crate::application::cqrs::{CommandHandler, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::commands::install_or_upgrade_plugin::{
    InstallOrUpgradePluginCommand, InstallOrUpgradePluginCommandHandler,
};
use crate::application::features::plugins::queries::get_marketplace_plugin::{
    GetMarketplacePluginQuery, GetMarketplacePluginQueryHandler,
};
use crate::application::features::plugins::queries::search_marketplace::{
    SearchMarketplaceQuery, SearchMarketplaceQueryHandler,
};
use crate::web::middleware::auth_middleware::AuthUser;
use crate::web::state::AppState;

#[derive(Debug, Deserialize)]
pub(crate) struct MarketplaceSearchParams {
    pub search: Option<String>,
    pub category: Option<String>,
    pub plugin_type: Option<String>,
}

#[derive(Debug, Deserialize)]
pub(crate) struct InstallMarketplaceBody {
    pub version: Option<String>,
    #[serde(default)]
    pub auto_update_mode: Option<String>,
    #[serde(default)]
    pub force: bool,
}

pub async fn search_marketplace(
    State(state): State<Arc<AppState>>,
    _user: AuthUser,
    Query(params): Query<MarketplaceSearchParams>,
) -> Result<impl IntoResponse, AppError> {
    let handler = SearchMarketplaceQueryHandler::new(state.catalog_plugins.clone());
    handler
        .handle(SearchMarketplaceQuery {
            search: params.search,
            category: params.category,
            plugin_type: params.plugin_type,
        })
        .await
        .map(Json)
}

pub async fn get_marketplace_plugin(
    State(state): State<Arc<AppState>>,
    _user: AuthUser,
    Path(slug): Path<String>,
) -> Result<impl IntoResponse, AppError> {
    let handler = GetMarketplacePluginQueryHandler::new(state.catalog_plugins.clone());
    let q = GetMarketplacePluginQuery { slug: slug.clone() };
    let out = handler.handle(q).await?;
    match out {
        Some(dto) => Ok(Json(dto).into_response()),
        None => Err(AppError::NotFound),
    }
}

pub async fn install_from_marketplace(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path(slug): Path<String>,
    Json(body): Json<InstallMarketplaceBody>,
) -> Result<impl IntoResponse, AppError> {
    let handler = InstallOrUpgradePluginCommandHandler::new(
        state.plugins.clone(),
        state.catalog_plugins.clone(),
        state.daemon_client.clone(),
    );

    let dto = handler
        .handle(InstallOrUpgradePluginCommand {
            actor: user.claims.user_uuid.to_string(),
            slug,
            version: body.version,
            auto_update_mode: body.auto_update_mode,
            force: body.force,
            accept_unsigned: false,
            github_repo: None,
            github_ref: None,
            github_path: None,
            manifest_json: None,
            plugin_type: None,
            category: None,
        })
        .await?;

    Ok((StatusCode::CREATED, Json(dto)).into_response())
}
