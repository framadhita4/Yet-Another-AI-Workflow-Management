use std::sync::Arc;

use axum::{
    extract::{Path, Query, State},
    Json,
};
use serde::Deserialize;
use uuid::Uuid;

use crate::application::cqrs::{CommandHandler, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::apps::commands::create_app::{
    CreateAppCommand, CreateAppCommandHandler,
};
use crate::application::features::apps::commands::update_app::{
    UpdateAppCommand, UpdateAppCommandHandler,
};
use crate::application::features::apps::dto::{AppDto, CreateAppRequestDto, UpdateAppRequestDto};
use crate::application::features::apps::queries::get_app::{GetAppQuery, GetAppQueryHandler};
use crate::application::features::apps::queries::list_apps::{ListAppsQuery, ListAppsQueryHandler};
use crate::web::state::AppState;

#[derive(Debug, Deserialize)]
pub struct ListAppsQueryParams {
    pub category: Option<String>,
}

pub async fn list_apps(
    State(state): State<Arc<AppState>>,
    Query(params): Query<ListAppsQueryParams>,
) -> Result<Json<Vec<AppDto>>, AppError> {
    let app_type = params.category.filter(|c| c != "all");
    let handler = ListAppsQueryHandler::new(state.apps.clone());
    handler.handle(ListAppsQuery { app_type }).await.map(Json)
}

pub async fn get_app(
    State(state): State<Arc<AppState>>,
    Path(app_id): Path<Uuid>,
) -> Result<Json<AppDto>, AppError> {
    let handler = GetAppQueryHandler::new(state.apps.clone());
    handler.handle(GetAppQuery { uuid: app_id }).await.map(Json)
}

pub async fn create_app(
    State(state): State<Arc<AppState>>,
    Json(req): Json<CreateAppRequestDto>,
) -> Result<Json<AppDto>, AppError> {
    let handler = CreateAppCommandHandler::new(state.apps.clone(), state.app_workflows.clone());
    handler
        .handle(CreateAppCommand {
            request: req,
            created_by: "system".to_string(),
        })
        .await
        .map(Json)
}

pub async fn update_app(
    State(state): State<Arc<AppState>>,
    Path(app_id): Path<Uuid>,
    Json(req): Json<UpdateAppRequestDto>,
) -> Result<Json<AppDto>, AppError> {
    let handler = UpdateAppCommandHandler::new(state.apps.clone(), state.app_workflows.clone());
    handler
        .handle(UpdateAppCommand {
            app_uuid: app_id,
            request: req,
            updated_by: "system".to_string(),
        })
        .await
        .map(Json)
}
