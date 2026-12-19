use std::sync::Arc;

use axum::{extract::State, response::IntoResponse, Json};

use crate::application::cqrs::CommandHandler;
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::commands::sync_catalog::{
    SyncCatalogCommand, SyncCatalogCommandHandler,
};
use crate::web::state::AppState;

pub async fn sync_catalog(
    State(state): State<Arc<AppState>>,
) -> Result<impl IntoResponse, AppError> {
    let handler = SyncCatalogCommandHandler::new(state.catalog_plugins.clone());
    let result = handler
        .handle(SyncCatalogCommand {
            synced_by: "internal-api".into(),
        })
        .await?;
    Ok(Json(result))
}
