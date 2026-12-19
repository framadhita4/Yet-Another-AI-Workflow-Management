use std::sync::Arc;

use axum::{
    extract::{Path, State},
    http::{header::AUTHORIZATION, HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use uuid::Uuid;

use crate::application::{
    cqrs::QueryHandler, ports::repositories::plugin_repository::PluginRepository,
};
use crate::application::{
    errors::app_error::AppError, features::plugins::queries::get_plugin::GetPluginQuery,
};
use crate::application::{
    features::plugins::queries::get_plugin::GetPluginQueryHandler,
    ports::repositories::plugin_credential_repository::PluginCredentialRepository,
};
use crate::domain::entities::plugin::PluginType;
use crate::web::middleware::auth_middleware::AuthUser;
use crate::web::state::AppState;

/// Create a public webhook path token: `POST /api/webhooks/{plugin}/{token}` will forward to the daemon.
pub async fn create_plugin_webhook(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path(plugin_slug): Path<String>,
) -> Result<impl IntoResponse, AppError> {
    let output = GetPluginQueryHandler::new(
        state.plugins.clone(),
        state.catalog_plugins.clone(),
        state.plugin_instances.clone(),
    )
    .handle(GetPluginQuery { plugin_slug })
    .await
    .map_err(|_| AppError::NotFound)?;

    let plugin = output.plugin;

    let token = state
        .webhook_tokens
        .insert_random_token(plugin.uuid, user.claims.user_uuid)
        .await?;

    let path = format!("/api/webhooks/{}/{}", plugin.uuid, token);
    Ok((
        StatusCode::CREATED,
        Json(serde_json::json!({ "url_path": path })),
    ))
}

fn bearer(headers: &HeaderMap) -> Option<&str> {
    let v = headers.get(AUTHORIZATION)?.to_str().ok()?;
    v.strip_prefix("Bearer ")
        .or_else(|| v.strip_prefix("bearer "))
}

/// `POST /api/internal/plugin-proxy/v1/chat/completions` — `Authorization: Bearer` plugin token; `X-YAWM-Llm-Plugin` = provider plugin UUID.
pub async fn plugin_llm_proxy(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<serde_json::Value>,
) -> axum::response::Response {
    use serde_json::json;

    async fn go(
        state: &Arc<AppState>,
        headers: &HeaderMap,
        body: &serde_json::Value,
    ) -> Result<axum::response::Response, AppError> {
        let t = bearer(headers).ok_or(AppError::Unauthorized)?;
        let claims = state.plugin_runtime_tokens.verify(t).await?;
        let target_str = headers
            .get("X-YAWM-Llm-Plugin")
            .and_then(|h| h.to_str().ok())
            .ok_or_else(|| {
                AppError::Validation("missing X-YAWM-Llm-Plugin (target LLM plugin UUID)".into())
            })?;
        let target_plugin = Uuid::parse_str(target_str)
            .map_err(|_| AppError::Validation("invalid X-YAWM-Llm-Plugin".into()))?;

        let plugin = state
            .plugins
            .get_by_uuid(target_plugin)
            .await?
            .ok_or(AppError::NotFound)?;
        if plugin.plugin_type != PluginType::ModelProvider {
            return Err(AppError::Validation(
                "X-YAWM-Llm-Plugin must reference a model_provider plugin".into(),
            ));
        }

        let creds = state
            .plugin_credentials
            .list_by_user_and_plugin(claims.user_uuid, &plugin.slug)
            .await?;
        let key_cipher = creds
            .iter()
            .find(|c| c.credential_name == "api_key")
            .ok_or_else(|| {
                AppError::Validation(
                    "no api_key for this user/provider; set credentials in settings".into(),
                )
            })?;
        let api_key = state
            .encryption
            .decrypt(&key_cipher.encrypted_value)
            .await
            .map_err(AppError::Infra)?;

        if plugin.slug != "yawm:openai" {
            return Err(AppError::Validation(
                "only yawm:openai is implemented in this OpenAI-style proxy; extend for other slugs"
                    .into(),
            ));
        }

        let url = "https://api.openai.com/v1/chat/completions";
        let resp = state
            .http_client
            .post(url)
            .header("Authorization", format!("Bearer {api_key}"))
            .header("Content-Type", "application/json")
            .json(body)
            .send()
            .await
            .map_err(|e| AppError::Infra(e.into()))?;

        let status = resp.status();
        let text = resp.text().await.map_err(|e| AppError::Infra(e.into()))?;
        let val: serde_json::Value =
            serde_json::from_str(&text).unwrap_or(serde_json::Value::String(text));

        Ok((
            StatusCode::from_u16(status.as_u16()).unwrap_or(StatusCode::BAD_GATEWAY),
            Json(val),
        )
            .into_response())
    }

    match go(&state, &headers, &body).await {
        Ok(r) => r,
        Err(e) => {
            let (code, msg) = map_plugin_proxy_error(&e);
            (code, Json(json!({ "error": { "message": msg } }))).into_response()
        }
    }
}

fn map_plugin_proxy_error(e: &AppError) -> (StatusCode, String) {
    match e {
        AppError::Unauthorized => (StatusCode::UNAUTHORIZED, e.to_string()),
        AppError::NotFound => (StatusCode::NOT_FOUND, e.to_string()),
        AppError::Validation(m) => (StatusCode::BAD_REQUEST, m.clone()),
        _ => (StatusCode::INTERNAL_SERVER_ERROR, "internal error".into()),
    }
}
