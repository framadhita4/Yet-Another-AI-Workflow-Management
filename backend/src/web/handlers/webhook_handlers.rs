use std::sync::Arc;

use axum::{
    body::Bytes,
    extract::{Path, State},
    response::IntoResponse,
    Json,
};

use crate::application::errors::app_error::AppError;
use crate::web::state::AppState;

/// `POST /api/webhooks/{plugin_uuid}/{token}` — public, validated by token row.
pub async fn plugin_webhook(
    State(state): State<Arc<AppState>>,
    Path((plugin_uuid, token)): Path<(uuid::Uuid, String)>,
    body: Bytes,
) -> Result<impl IntoResponse, AppError> {
    let res = state.webhook_tokens.find_active_by_token(&token).await?;

    let Some((p, _user)) = res else {
        return Err(AppError::NotFound);
    };
    if p != plugin_uuid {
        return Err(AppError::NotFound);
    }

    let payload: serde_json::Value = serde_json::from_slice(&body)
        .unwrap_or_else(|_| serde_json::Value::String(String::from_utf8_lossy(&body).to_string()));

    let v = state
        .daemon_client
        .forward_webhook(plugin_uuid, payload)
        .await
        .map_err(|e| {
            tracing::error!(error = ?e, "webhook forward failed");
            AppError::Infra(e)
        })?;

    Ok(Json(v))
}
