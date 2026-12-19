use std::sync::Arc;

use axum::{extract::State, Json};
use serde::Serialize;
use serde_json::Value;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::rag_config_utils::embedding_selection;
use crate::application::features::knowledge::services::{
    user_openai_api_key, user_plugin_credential, YAWM_OPENAI_PLUGIN_SLUG,
};
use crate::application::features::plugins::provider_manifest::effective_manifest_json;
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::application::ports::services::embedding_service::EmbeddingService;
use crate::application::ports::services::llm_service::LlmService;
use crate::domain::entities::plugin::{InstallStatus, PluginType};
use crate::infrastructure::services::embedding::plugin_embedding_service::{
    EmbeddingProtocol, PluginEmbeddingService,
};
use crate::infrastructure::services::llm::openai_llm_service::OpenAiLlmService;
use crate::web::middleware::auth_middleware::AuthUser;
use crate::web::state::AppState;

const OPENAI_PLUGIN_SETUP_MSG: &str =
    "Install the OpenAI model provider plugin (yawm:openai) and save your API key.";

pub async fn embedding_service_for_rag_config(
    state: &AppState,
    user_uuid: Uuid,
    rag_config: &str,
) -> Result<Arc<dyn EmbeddingService>, AppError> {
    let selection = embedding_selection(
        rag_config,
        &state.knowledge_ai_runtime.embedding_provider,
        &state.knowledge_ai_runtime.embedding_model,
        state.knowledge_ai_runtime.embedding_dimensions,
    );
    let plugin = state
        .plugins
        .get_by_slug(&selection.plugin_slug)
        .await?
        .ok_or_else(|| {
            AppError::Validation(format!(
                "Install embedding provider plugin '{}' first.",
                selection.plugin_slug
            ))
        })?;

    if plugin.plugin_type != PluginType::ModelProvider || !plugin.is_enabled {
        return Err(AppError::Validation(format!(
            "Embedding provider plugin '{}' must be an enabled model provider.",
            selection.plugin_slug
        )));
    }
    if matches!(
        plugin.install_status,
        InstallStatus::Incompatible | InstallStatus::Failed | InstallStatus::Installing
    ) {
        return Err(AppError::Validation(format!(
            "Embedding provider plugin '{}' is not ready.",
            selection.plugin_slug
        )));
    }

    let manifest: Value = serde_json::from_str(&effective_manifest_json(&plugin)?)
        .map_err(|error| AppError::Validation(format!("invalid provider manifest: {error}")))?;
    validate_embedding_model(&manifest, &selection.model)?;
    let embedding = manifest
        .get("embedding")
        .ok_or_else(|| AppError::Validation("provider has no embedding configuration".into()))?;
    let protocol_name = required_manifest_string(embedding, "protocol")?;
    let endpoint = required_manifest_string(embedding, "endpoint")?;
    let credential_name = embedding
        .get("credential")
        .and_then(Value::as_str)
        .unwrap_or("api_key");
    let api_key = user_plugin_credential(
        &state.plugin_credentials,
        &state.encryption,
        user_uuid,
        &selection.plugin_slug,
        credential_name,
    )
    .await?
    .ok_or_else(|| {
        AppError::Validation(format!(
            "Configure credential '{}' for embedding provider '{}'.",
            credential_name, selection.plugin_slug
        ))
    })?;
    let protocol = EmbeddingProtocol::try_from(protocol_name).map_err(AppError::Infra)?;

    Ok(Arc::new(PluginEmbeddingService::new(
        protocol,
        endpoint.to_string(),
        api_key,
        selection.model,
        selection.dimensions,
        selection.normalize,
    )))
}

fn validate_embedding_model(manifest: &Value, selected_model: &str) -> Result<(), AppError> {
    let supported = manifest
        .get("models")
        .and_then(Value::as_array)
        .is_some_and(|models| {
            models.iter().any(|model| {
                model.get("id").and_then(Value::as_str) == Some(selected_model)
                    && model.get("category").and_then(Value::as_str) == Some("embedding")
            })
        });
    supported.then_some(()).ok_or_else(|| {
        AppError::Validation(format!(
            "Model '{selected_model}' is not an embedding model in the selected provider."
        ))
    })
}

fn required_manifest_string<'a>(value: &'a Value, key: &str) -> Result<&'a str, AppError> {
    value.get(key).and_then(Value::as_str).ok_or_else(|| {
        AppError::Validation(format!(
            "provider embedding configuration is missing '{key}'"
        ))
    })
}

pub async fn llm_service_for_user(
    state: &AppState,
    user_uuid: Uuid,
) -> Result<Arc<dyn LlmService>, AppError> {
    if state.knowledge_ai_runtime.llm_provider != "openai" {
        return Ok(state.llm_service.clone());
    }
    let key = user_openai_api_key(&state.plugin_credentials, &state.encryption, user_uuid)
        .await?
        .ok_or_else(|| AppError::Validation(OPENAI_PLUGIN_SETUP_MSG.into()))?;
    Ok(Arc::new(OpenAiLlmService::new(key)))
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct KnowledgeOpenAiPrereqDto {
    pub embedding_uses_open_ai: bool,
    pub llm_uses_open_ai: bool,
    pub open_ai_plugin_installed: bool,
    pub open_ai_api_key_configured: bool,
}

pub async fn knowledge_openai_prereq(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
) -> Result<Json<KnowledgeOpenAiPrereqDto>, AppError> {
    let open_ai_plugin_installed = state
        .plugins
        .get_by_slug(YAWM_OPENAI_PLUGIN_SLUG)
        .await?
        .is_some();
    let open_ai_api_key_configured = user_openai_api_key(
        &state.plugin_credentials,
        &state.encryption,
        user.claims.user_uuid,
    )
    .await?
    .is_some();
    Ok(Json(KnowledgeOpenAiPrereqDto {
        embedding_uses_open_ai: false,
        llm_uses_open_ai: state.knowledge_ai_runtime.llm_provider == "openai",
        open_ai_plugin_installed,
        open_ai_api_key_configured,
    }))
}
