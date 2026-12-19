use std::sync::Arc;

use axum::{
    extract::{Multipart, Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use serde::Deserialize;
use serde_json::Value as JsonValue;

use crate::application::cqrs::{CommandHandler, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::commands::delete_plugin_credential::{
    DeletePluginCredentialCommand, DeletePluginCredentialCommandHandler,
};
use crate::application::features::plugins::commands::disable_plugin::{
    DisablePluginCommand, DisablePluginCommandHandler,
};
use crate::application::features::plugins::commands::enable_plugin::{
    EnablePluginCommand, EnablePluginCommandHandler,
};
use crate::application::features::plugins::commands::install_or_upgrade_plugin::{
    InstallOrUpgradePluginCommand, InstallOrUpgradePluginCommandHandler,
};
use crate::application::features::plugins::commands::uninstall_plugin::{
    UninstallPluginCommand, UninstallPluginCommandHandler,
};
use crate::application::features::plugins::commands::upsert_plugin_credential::{
    UpsertPluginCredentialCommand, UpsertPluginCredentialCommandHandler,
};
use crate::application::features::plugins::provider_manifest::{
    slug_from_provider_name, yaml_to_manifest_json,
};
use crate::application::features::plugins::queries::get_plugin::{
    GetPluginQuery, GetPluginQueryHandler,
};
use crate::application::features::plugins::queries::list_plugin_credentials::{
    ListPluginCredentialsQuery, ListPluginCredentialsQueryHandler,
};
use crate::application::features::plugins::queries::list_plugin_models::{
    ListPluginModelsQuery, ListPluginModelsQueryHandler,
};
use crate::application::features::plugins::queries::list_plugins::{
    ListPluginsQuery, ListPluginsQueryHandler,
};
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::web::middleware::auth_middleware::AuthUser;
use crate::web::state::AppState;

#[derive(Debug, Deserialize)]
pub(crate) struct ListPluginsParams {
    pub plugin_type: Option<String>,
    pub category: Option<String>,
    pub enabled: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub(crate) struct InstallPluginBody {
    /// GitHub repository in `owner/repo` form, or a full `https://github.com/owner/repo` URL.
    pub repo: String,
    /// Git ref (branch, tag, or SHA).
    #[serde(default = "default_git_ref")]
    pub git_ref: String,
    /// Optional path inside the repo where `plugin.yaml` lives.
    pub path: Option<String>,
    #[serde(default)]
    pub accept_unsigned: bool,
}

fn default_git_ref() -> String {
    "main".to_string()
}

#[derive(Debug, Deserialize)]
pub(crate) struct UpsertCredentialBody {
    pub value: String,
}

#[derive(Debug, Deserialize)]
pub(crate) struct ListPluginModelsParams {
    pub category: Option<String>,
}

#[derive(Debug, Deserialize)]
pub(crate) struct InstallPluginFromYamlParams {
    #[serde(default)]
    pub accept_unsigned: bool,
}

pub async fn list_plugins(
    State(state): State<Arc<AppState>>,
    _user: AuthUser,
    Query(params): Query<ListPluginsParams>,
) -> Result<impl IntoResponse, AppError> {
    let handler =
        ListPluginsQueryHandler::new(state.plugins.clone(), state.catalog_plugins.clone());
    handler
        .handle(ListPluginsQuery {
            plugin_type: params.plugin_type,
            category: params.category,
            enabled: params.enabled,
        })
        .await
        .map(Json)
}

pub async fn get_plugin(
    State(state): State<Arc<AppState>>,
    _user: AuthUser,
    Path(plugin_slug): Path<String>,
) -> Result<impl IntoResponse, AppError> {
    let handler = GetPluginQueryHandler::new(
        state.plugins.clone(),
        state.catalog_plugins.clone(),
        state.plugin_instances.clone(),
    );
    handler
        .handle(GetPluginQuery { plugin_slug })
        .await
        .map(Json)
}

pub async fn install_plugin(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Json(body): Json<InstallPluginBody>,
) -> Result<(StatusCode, impl IntoResponse), AppError> {
    let (repo, raw_url) = github_repo_to_raw_base(body.repo.as_str(), body.git_ref.as_str())
        .ok_or_else(|| AppError::Validation("invalid github repo".into()))?;

    let plugin_yaml_url = format!(
        "{raw_url}/{}plugin.yaml",
        body.path
            .as_deref()
            .map(|p| {
                let p = p.trim().trim_matches('/');
                if p.is_empty() {
                    "".to_string()
                } else {
                    format!("{p}/")
                }
            })
            .unwrap_or_default()
    );

    let yaml = state
        .http_client
        .get(&plugin_yaml_url)
        .send()
        .await
        .map_err(|e| AppError::Infra(e.into()))?
        .error_for_status()
        .map_err(|e| AppError::Infra(e.into()))?
        .text()
        .await
        .map_err(|e| AppError::Infra(e.into()))?;

    let manifest_json = plugin_yaml_to_manifest_json(&yaml)?;
    let (name, version, plugin_type, category) = plugin_manifest_required_fields(&manifest_json)?;
    let slug = format!("yawm:{name}");

    let handler = InstallOrUpgradePluginCommandHandler::new(
        state.plugins.clone(),
        state.catalog_plugins.clone(),
        state.daemon_client.clone(),
    );
    handler
        .handle(InstallOrUpgradePluginCommand {
            actor: user.claims.user_uuid.to_string(),
            slug,
            version: Some(version),
            auto_update_mode: None,
            force: false,
            accept_unsigned: body.accept_unsigned,
            github_repo: Some(repo),
            github_ref: Some(body.git_ref),
            github_path: body.path,
            manifest_json: Some(manifest_json),
            plugin_type: Some(plugin_type),
            category: Some(category),
        })
        .await
        .map(|dto| (StatusCode::CREATED, Json(dto)))
}

fn github_repo_to_raw_base(repo: &str, git_ref: &str) -> Option<(String, String)> {
    let r = repo.trim();
    let r = r.strip_prefix("https://github.com/").unwrap_or(r);
    let r = r.strip_prefix("http://github.com/").unwrap_or(r);
    let r = r.trim_matches('/');
    if r.split('/').count() != 2 {
        return None;
    }
    let raw = format!("https://raw.githubusercontent.com/{r}/{git_ref}");
    Some((r.to_string(), raw))
}

fn plugin_yaml_to_manifest_json(yaml: &str) -> Result<String, AppError> {
    let value: JsonValue = serde_yaml::from_str(yaml)
        .map_err(|e| AppError::Validation(format!("invalid plugin.yaml: {e}")))?;
    serde_json::to_string(&value)
        .map_err(|e| AppError::Validation(format!("failed to serialize manifest: {e}")))
}

fn plugin_manifest_required_fields(
    manifest_json: &str,
) -> Result<(String, String, String, String), AppError> {
    let v: JsonValue = serde_json::from_str(manifest_json)
        .map_err(|e| AppError::Validation(format!("invalid manifest_json: {e}")))?;
    let name = v
        .get("name")
        .and_then(|x| x.as_str())
        .ok_or_else(|| AppError::Validation("manifest missing name".into()))?;
    let version = v
        .get("version")
        .and_then(|x| x.as_str())
        .ok_or_else(|| AppError::Validation("manifest missing version".into()))?;
    let plugin_type = v
        .get("type")
        .and_then(|x| x.as_str())
        .ok_or_else(|| AppError::Validation("manifest missing type".into()))?;
    let category = v
        .get("category")
        .and_then(|x| x.as_str())
        .unwrap_or("utility");
    Ok((
        name.trim().to_lowercase(),
        version.to_string(),
        plugin_type.to_string(),
        category.trim().to_lowercase(),
    ))
}

pub async fn uninstall_plugin(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path(plugin_slug): Path<String>,
) -> Result<StatusCode, AppError> {
    let plugin = state
        .plugins
        .get_by_slug(&plugin_slug)
        .await?
        .ok_or(AppError::NotFound)?;

    let handler =
        UninstallPluginCommandHandler::new(state.plugins.clone(), state.daemon_client.clone());
    handler
        .handle(UninstallPluginCommand {
            plugin_uuid: plugin.uuid,
            uninstalled_by: user.claims.user_uuid.to_string(),
        })
        .await
        .map(|_| StatusCode::NO_CONTENT)
}

#[derive(Debug, Deserialize)]
pub(crate) struct UpgradePluginBody {
    pub version: Option<String>,
    #[serde(default)]
    pub force: bool,
}

pub async fn upgrade_plugin(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path(plugin_slug): Path<String>,
    Json(body): Json<UpgradePluginBody>,
) -> Result<impl IntoResponse, AppError> {
    let handler = InstallOrUpgradePluginCommandHandler::new(
        state.plugins.clone(),
        state.catalog_plugins.clone(),
        state.daemon_client.clone(),
    );
    let dto = handler
        .handle(InstallOrUpgradePluginCommand {
            actor: user.claims.user_uuid.to_string(),
            slug: plugin_slug,
            version: body.version,
            auto_update_mode: None,
            force: body.force,
            accept_unsigned: false,
            github_repo: None,
            github_ref: None,
            github_path: None,
            manifest_json: None,
            plugin_type: None,
            category: None,
        })
        .await?;
    Ok(Json(dto))
}

pub async fn enable_plugin(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path(plugin_slug): Path<String>,
) -> Result<StatusCode, AppError> {
    let handler = EnablePluginCommandHandler::new(
        state.plugins.clone(),
        state.daemon_client.clone(),
        state.plugin_runtime_tokens.clone(),
        state.public_api_url.clone(),
    );
    handler
        .handle(EnablePluginCommand {
            plugin_slug,
            user_uuid: user.claims.user_uuid,
            user_email: user.claims.email,
        })
        .await
        .map(|_| StatusCode::NO_CONTENT)
}

pub async fn disable_plugin(
    State(state): State<Arc<AppState>>,
    _user: AuthUser,
    Path(plugin_slug): Path<String>,
) -> Result<StatusCode, AppError> {
    let handler =
        DisablePluginCommandHandler::new(state.plugins.clone(), state.daemon_client.clone());
    handler
        .handle(DisablePluginCommand { plugin_slug })
        .await
        .map(|_| StatusCode::NO_CONTENT)
}

pub async fn list_plugin_credentials(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path(plugin_slug): Path<String>,
) -> Result<impl IntoResponse, AppError> {
    let handler = ListPluginCredentialsQueryHandler::new(
        state.plugin_credentials.clone(),
        state.encryption.clone(),
    );
    handler
        .handle(ListPluginCredentialsQuery {
            user_uuid: user.claims.user_uuid,
            plugin_slug,
        })
        .await
        .map(Json)
}

pub async fn upsert_plugin_credential(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path((plugin_slug, credential_name)): Path<(String, String)>,
    Json(body): Json<UpsertCredentialBody>,
) -> Result<StatusCode, AppError> {
    let handler = UpsertPluginCredentialCommandHandler::new(
        state.plugins.clone(),
        state.plugin_credentials.clone(),
        state.encryption.clone(),
    );
    handler
        .handle(UpsertPluginCredentialCommand {
            user_uuid: user.claims.user_uuid,
            plugin_slug,
            credential_name,
            value: body.value,
        })
        .await
        .map(|_| StatusCode::NO_CONTENT)
}

pub async fn list_plugin_models(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path(plugin_slug): Path<String>,
    Query(params): Query<ListPluginModelsParams>,
) -> Result<impl IntoResponse, AppError> {
    let handler = ListPluginModelsQueryHandler::new(state.plugins.clone());
    handler
        .handle(ListPluginModelsQuery {
            user_uuid: user.claims.user_uuid,
            plugin_slug,
            category: params.category,
        })
        .await
        .map(Json)
}

pub async fn install_plugin_from_yaml(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Query(params): Query<InstallPluginFromYamlParams>,
    mut multipart: Multipart,
) -> Result<(StatusCode, impl IntoResponse), AppError> {
    let mut yaml_content: Option<String> = None;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| AppError::Validation(format!("invalid multipart payload: {e}")))?
    {
        if field.name() == Some("file") {
            let bytes = field
                .bytes()
                .await
                .map_err(|e| AppError::Validation(format!("failed to read file: {e}")))?;
            yaml_content = Some(String::from_utf8(bytes.to_vec()).map_err(|_| {
                AppError::Validation("provider manifest file must be valid UTF-8".into())
            })?);
            break;
        }
    }

    let yaml = yaml_content
        .ok_or_else(|| AppError::Validation("multipart field `file` is required".into()))?;

    let (manifest_json, parsed) = yaml_to_manifest_json(&yaml)?;
    let slug = slug_from_provider_name(&parsed.name);

    if !params.accept_unsigned {
        return Err(AppError::Validation(
            "unsigned provider manifest: set accept_unsigned to true to acknowledge risk".into(),
        ));
    }

    let plugin = crate::domain::entities::plugin::Plugin::new(
        slug,
        parsed.version,
        manifest_json,
        crate::domain::entities::plugin::PluginType::ModelProvider,
        "llm".to_string(),
        false,
        crate::domain::entities::plugin::SignatureStatus::Unsigned,
        crate::domain::entities::plugin::InstallSource::Local,
        user.claims.user_uuid.to_string(),
        None,
    )
    .map_err(AppError::Domain)?;

    let saved = state.plugins.insert(&plugin).await?;
    Ok((
        StatusCode::CREATED,
        Json(crate::application::features::plugins::dto::plugin_dto::PluginDto::from(saved)),
    ))
}

pub async fn delete_plugin_credential(
    State(state): State<Arc<AppState>>,
    user: AuthUser,
    Path((plugin_slug, credential_name)): Path<(String, String)>,
) -> Result<StatusCode, AppError> {
    let handler = DeletePluginCredentialCommandHandler::new(state.plugin_credentials.clone());
    handler
        .handle(DeletePluginCredentialCommand {
            user_uuid: user.claims.user_uuid,
            plugin_slug,
            credential_name,
        })
        .await
        .map(|_| StatusCode::NO_CONTENT)
}
