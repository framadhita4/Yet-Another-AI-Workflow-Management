use axum::{
    extract::{Path, State},
    response::{
        sse::{Event, KeepAlive, Sse},
        IntoResponse,
    },
    Json,
};
use futures::StreamExt;
use serde::Deserialize;
use std::{convert::Infallible, sync::Arc};
use uuid::Uuid;

use super::provider_services::{embedding_service_for_rag_config, llm_service_for_user};
use crate::application::cqrs::QueryHandler;
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::qa::query_knowledge::{
    QueryKnowledgeQuery, QueryKnowledgeQueryHandler,
};
use crate::web::{middleware::auth_middleware::AuthUser, state::AppState};

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct QueryKnowledgeRequestDto {
    pub query: String,
    pub top_k: Option<i64>,
    pub model: Option<String>,
}

pub async fn query_knowledge(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path(collection_uuid): Path<Uuid>,
    Json(request): Json<QueryKnowledgeRequestDto>,
) -> Result<impl IntoResponse, AppError> {
    let collection = state
        .knowledge_collections
        .get_by_uuid(collection_uuid)
        .await?
        .ok_or(AppError::NotFound)?;
    let embedding_service =
        embedding_service_for_rag_config(&state, user.claims.user_uuid, &collection.rag_config)
            .await?;
    let llm_service = llm_service_for_user(&state, user.claims.user_uuid).await?;
    let stream = QueryKnowledgeQueryHandler::new(
        state.knowledge_collections.clone(),
        state.knowledge_chunks.clone(),
        embedding_service,
        llm_service,
    )
    .handle(QueryKnowledgeQuery {
        collection_uuid,
        query: request.query,
        top_k: request.top_k.unwrap_or(5),
        model: request.model.unwrap_or_else(|| "gpt-4o-mini".into()),
    })
    .await?;
    let stream = stream.map(|result| -> Result<Event, Infallible> {
        match result {
            Ok(token) => Ok(Event::default().data(token)),
            Err(error) => Ok(Event::default()
                .event("error")
                .data(format!("Error: {error}"))),
        }
    });
    Ok(Sse::new(stream).keep_alive(KeepAlive::default()))
}
