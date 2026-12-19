use axum::{extract::State, Json};
use std::sync::Arc;

use super::provider_services::embedding_service_for_rag_config;
use crate::application::cqrs::QueryHandler;
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::{
    chunking::{
        dto::preview_chunks_dto::{PreviewChunksRequestDto, PreviewChunksResponseDto},
        queries::preview_chunks::{PreviewChunksQuery, PreviewChunksQueryHandler},
    },
    chunks::{
        dto::chunk_dto::{KnowledgeChunkDto, SearchChunksRequestDto},
        queries::search_chunks::{SearchChunksQuery, SearchChunksQueryHandler},
    },
    rag_config_utils::retrieval_requires_query_embedding,
};
use crate::web::{middleware::auth_middleware::AuthUser, state::AppState};

pub async fn search_chunks(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Json(request): Json<SearchChunksRequestDto>,
) -> Result<Json<Vec<KnowledgeChunkDto>>, AppError> {
    let collection = state
        .knowledge_collections
        .get_by_uuid(request.collection_uuid)
        .await?
        .ok_or(AppError::NotFound)?;
    let embedding_service = if retrieval_requires_query_embedding(&collection.rag_config) {
        embedding_service_for_rag_config(&state, user.claims.user_uuid, &collection.rag_config)
            .await?
    } else {
        state.embedding_service.clone()
    };
    SearchChunksQueryHandler::new(
        state.knowledge_collections.clone(),
        state.knowledge_chunks.clone(),
        embedding_service,
    )
    .handle(SearchChunksQuery {
        collection_uuid: request.collection_uuid,
        query: request.query,
        top_k: request.top_k.unwrap_or(10),
    })
    .await
    .map(Json)
}

pub async fn preview_chunks(
    State(state): State<Arc<AppState>>,
    Json(request): Json<PreviewChunksRequestDto>,
) -> Result<Json<PreviewChunksResponseDto>, AppError> {
    PreviewChunksQueryHandler::new(state.temp_file_store.clone())
        .handle(PreviewChunksQuery { request })
        .await
        .map(Json)
}
