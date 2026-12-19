use axum::{
    extract::{Path, State},
    Json,
};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use uuid::Uuid;

use super::provider_services::embedding_service_for_rag_config;
use crate::application::cqrs::{CommandHandler, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::documents::{
    commands::{
        add_document::{AddDocumentCommand, AddDocumentCommandHandler},
        delete_document::{DeleteDocumentCommand, DeleteDocumentCommandHandler},
        ingest_document::{IngestDocumentCommand, IngestDocumentCommandHandler},
    },
    dto::document_dto::{KnowledgeDocumentDto, UploadDocumentRequestDto},
    queries::{
        list_documents::{ListDocumentsQuery, ListDocumentsQueryHandler},
        parse_document::{ParseDocumentQuery, ParseDocumentQueryHandler},
    },
};
use crate::web::{middleware::auth_middleware::AuthUser, state::AppState};

pub async fn list_documents(
    State(state): State<Arc<AppState>>,
    Path(collection_uuid): Path<Uuid>,
) -> Result<Json<Vec<KnowledgeDocumentDto>>, AppError> {
    ListDocumentsQueryHandler::new(state.knowledge_documents.clone())
        .handle(ListDocumentsQuery { collection_uuid })
        .await
        .map(Json)
}

pub async fn add_document(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Json(request): Json<UploadDocumentRequestDto>,
) -> Result<Json<KnowledgeDocumentDto>, AppError> {
    let collection = state
        .knowledge_collections
        .get_by_uuid(request.collection_uuid)
        .await?
        .ok_or(AppError::NotFound)?;
    let embedding_service =
        embedding_service_for_rag_config(&state, user.claims.user_uuid, &collection.rag_config)
            .await?;
    let temp_file_uuid = request.temp_file_uuid;
    let collection_uuid = request.collection_uuid;
    let document = AddDocumentCommandHandler::new(
        state.knowledge_collections.clone(),
        state.knowledge_documents.clone(),
    )
    .handle(AddDocumentCommand {
        collection_uuid,
        file_name: request.file_name,
        mime_type: request.mime_type,
        size_bytes: request.size_bytes,
        created_by: "system".into(),
    })
    .await?;
    let document_uuid = document.uuid;
    let documents = state.knowledge_documents.clone();
    let handler = IngestDocumentCommandHandler::new(
        state.knowledge_collections.clone(),
        state.knowledge_documents.clone(),
        state.knowledge_chunks.clone(),
        state.temp_file_store.clone(),
        embedding_service,
    );
    tokio::spawn(async move {
        if let Err(error) = handler
            .handle(IngestDocumentCommand {
                document_uuid,
                collection_uuid,
                temp_file_uuid,
                created_by: "system".into(),
            })
            .await
        {
            tracing::error!(%document_uuid, %error, "background ingest failed");
            let error_message = error.to_string();
            if let Err(status_error) = documents
                .update_status(document_uuid, "failed", 0, Some(&error_message))
                .await
            {
                tracing::error!(%document_uuid, %status_error, "failed to persist ingest failure");
            }
        }
    });
    Ok(Json(document))
}

pub async fn delete_document(
    State(state): State<Arc<AppState>>,
    Path(uuid): Path<Uuid>,
) -> Result<(), AppError> {
    DeleteDocumentCommandHandler::new(
        state.knowledge_documents.clone(),
        state.knowledge_chunks.clone(),
    )
    .handle(DeleteDocumentCommand {
        document_uuid: uuid,
        deleted_by: "system".into(),
    })
    .await
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ParseDocumentRequestDto {
    pub file_uuid: Uuid,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ParseDocumentResponseDto {
    pub text: String,
}

pub async fn parse_document(
    State(state): State<Arc<AppState>>,
    Json(request): Json<ParseDocumentRequestDto>,
) -> Result<Json<ParseDocumentResponseDto>, AppError> {
    let text = ParseDocumentQueryHandler::new(
        state.temp_file_store.clone(),
        state.document_parser.clone(),
    )
    .handle(ParseDocumentQuery {
        file_uuid: request.file_uuid,
    })
    .await?;
    Ok(Json(ParseDocumentResponseDto { text }))
}
