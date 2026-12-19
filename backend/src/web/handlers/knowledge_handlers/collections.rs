use axum::{
    extract::{Path, State},
    Json,
};
use std::sync::Arc;
use uuid::Uuid;

use crate::application::cqrs::{CommandHandler, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::collections::{
    commands::{
        create_collection::{CreateCollectionCommand, CreateCollectionCommandHandler},
        delete_collection::{DeleteCollectionCommand, DeleteCollectionCommandHandler},
        update_collection::{UpdateCollectionCommand, UpdateCollectionCommandHandler},
    },
    dto::collection_dto::{
        CreateCollectionRequestDto, KnowledgeCollectionDto, UpdateCollectionRequestDto,
    },
    queries::{
        get_collection::{GetCollectionQuery, GetCollectionQueryHandler},
        list_collections::{ListCollectionsQuery, ListCollectionsQueryHandler},
    },
};
use crate::web::state::AppState;

pub async fn list_collections(
    State(state): State<Arc<AppState>>,
) -> Result<Json<Vec<KnowledgeCollectionDto>>, AppError> {
    ListCollectionsQueryHandler::new(
        state.knowledge_collections.clone(),
        state.knowledge_documents.clone(),
    )
    .handle(ListCollectionsQuery)
    .await
    .map(Json)
}
pub async fn get_collection(
    State(state): State<Arc<AppState>>,
    Path(uuid): Path<Uuid>,
) -> Result<Json<KnowledgeCollectionDto>, AppError> {
    GetCollectionQueryHandler::new(
        state.knowledge_collections.clone(),
        state.knowledge_documents.clone(),
    )
    .handle(GetCollectionQuery { uuid })
    .await
    .map(Json)
}
pub async fn create_collection(
    State(state): State<Arc<AppState>>,
    Json(request): Json<CreateCollectionRequestDto>,
) -> Result<Json<KnowledgeCollectionDto>, AppError> {
    CreateCollectionCommandHandler::new(state.knowledge_collections.clone())
        .handle(CreateCollectionCommand {
            request,
            created_by: "system".into(),
        })
        .await
        .map(Json)
}
pub async fn update_collection(
    State(state): State<Arc<AppState>>,
    Path(uuid): Path<Uuid>,
    Json(request): Json<UpdateCollectionRequestDto>,
) -> Result<Json<KnowledgeCollectionDto>, AppError> {
    UpdateCollectionCommandHandler::new(
        state.knowledge_collections.clone(),
        state.knowledge_documents.clone(),
    )
    .handle(UpdateCollectionCommand {
        uuid,
        request,
        updated_by: "system".into(),
    })
    .await
    .map(Json)
}
pub async fn delete_collection(
    State(state): State<Arc<AppState>>,
    Path(uuid): Path<Uuid>,
) -> Result<(), AppError> {
    DeleteCollectionCommandHandler::new(
        state.knowledge_collections.clone(),
        state.knowledge_chunks.clone(),
    )
    .handle(DeleteCollectionCommand {
        uuid,
        deleted_by: "system".into(),
    })
    .await
}
