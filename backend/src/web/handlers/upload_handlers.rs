use std::sync::Arc;

use axum::{
    extract::{Multipart, Path, State},
    http::header,
    response::Response,
    Json,
};
use serde::Serialize;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::web::state::AppState;

#[derive(Debug, Serialize)]
pub struct UploadFileResponse {
    pub uuid: Uuid,
    pub file_name: String,
    pub mime_type: String,
    pub size_bytes: u64,
}

pub async fn upload_file(
    State(state): State<Arc<AppState>>,
    mut multipart: Multipart,
) -> Result<Json<UploadFileResponse>, AppError> {
    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| AppError::Validation(format!("invalid multipart payload: {e}")))?
    {
        if field.name() != Some("file") {
            continue;
        }

        let file_name = field
            .file_name()
            .map(str::to_string)
            .filter(|name| !name.trim().is_empty())
            .unwrap_or_else(|| "upload.bin".to_string());
        let mime_type = field
            .content_type()
            .map(str::to_string)
            .unwrap_or_else(|| "application/octet-stream".to_string());
        let bytes = field
            .bytes()
            .await
            .map_err(|e| {
                let err_str = e.to_string();
                if err_str.contains("multipart/form-data") || err_str.contains("limit") {
                    AppError::Validation(format!(
                        "invalid uploaded file: {err_str} (file may exceed upload size limit or connection was interrupted)"
                    ))
                } else {
                    AppError::Validation(format!("invalid uploaded file: {err_str}"))
                }
            })?
            .to_vec();

        if bytes.is_empty() {
            return Err(AppError::Validation(
                "uploaded file must not be empty".into(),
            ));
        }

        let stored = state
            .temp_file_store
            .store(file_name, mime_type, bytes)
            .await?;

        return Ok(Json(UploadFileResponse {
            uuid: stored.uuid,
            file_name: stored.file_name,
            mime_type: stored.mime_type,
            size_bytes: stored.size_bytes,
        }));
    }

    Err(AppError::Validation(
        "multipart field `file` is required".into(),
    ))
}

pub async fn get_uploaded_file(
    State(state): State<Arc<AppState>>,
    Path(file_id): Path<Uuid>,
) -> Result<Response, AppError> {
    let file = state.temp_file_store.read(file_id).await?;
    let content_type = file
        .metadata
        .mime_type
        .parse()
        .unwrap_or(header::HeaderValue::from_static("application/octet-stream"));

    let response = Response::builder()
        .header(header::CONTENT_TYPE, content_type)
        .header(header::CACHE_CONTROL, "public, max-age=31536000, immutable")
        .body(axum::body::Body::from(file.bytes))
        .map_err(|e| AppError::Validation(format!("failed to build response: {e}")))?;

    Ok(response)
}
