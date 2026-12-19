use serde::Deserialize;
use serde_json::Value;

use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::plugin_model_dto::PluginModelDto;
use crate::domain::entities::plugin::Plugin;

#[derive(Debug, Deserialize)]
pub struct ProviderCompatYaml {
    pub backend: Option<String>,
    pub daemon: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ProviderManifestYaml {
    pub version: String,
    #[serde(rename = "type")]
    pub plugin_type: String,
    pub name: String,
    pub display_name: String,
    pub description: Option<String>,
    pub credentials: Option<Vec<serde_json::Value>>,
    pub models: Vec<ProviderManifestModelYaml>,
    pub embedding: Option<ProviderEmbeddingYaml>,
    #[serde(default)]
    pub compat: Option<ProviderCompatYaml>,
}

#[derive(Debug, Clone, Deserialize, serde::Serialize)]
pub struct ProviderEmbeddingYaml {
    pub protocol: String,
    pub endpoint: String,
    #[serde(default = "default_credential_name")]
    pub credential: String,
}

fn default_credential_name() -> String {
    "api_key".to_string()
}

impl ProviderManifestYaml {
    pub fn compat_backend(&self) -> Option<String> {
        self.compat.as_ref().and_then(|c| c.backend.clone())
    }

    pub fn compat_daemon(&self) -> Option<String> {
        self.compat.as_ref().and_then(|c| c.daemon.clone())
    }
}

#[derive(Debug, Deserialize)]
pub struct ProviderManifestModelYaml {
    pub id: String,
    pub name: String,
    pub category: String,
    pub tags: Option<Vec<String>>,
}

pub fn parse_models_from_manifest_json(
    manifest_json: &str,
) -> Result<Vec<PluginModelDto>, AppError> {
    let value: Value = serde_json::from_str(manifest_json)
        .map_err(|e| AppError::Validation(format!("invalid manifest_json: {e}")))?;

    parse_models_from_manifest_value(&value)
}

pub fn parse_models_from_manifest_value(value: &Value) -> Result<Vec<PluginModelDto>, AppError> {
    let models = value
        .get("models")
        .and_then(|v| v.as_array())
        .ok_or_else(|| AppError::Validation("manifest has no models array".to_string()))?;

    let mut result = Vec::with_capacity(models.len());

    for model in models {
        let id = model
            .get("id")
            .and_then(|v| v.as_str())
            .ok_or_else(|| AppError::Validation("model entry missing id".to_string()))?
            .to_string();

        let name = model
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or(&id)
            .to_string();

        let category = model
            .get("category")
            .and_then(|v| v.as_str())
            .ok_or_else(|| AppError::Validation(format!("model '{id}' missing category")))?
            .to_string();

        let tags = model
            .get("tags")
            .and_then(|v| v.as_array())
            .map(|arr| {
                arr.iter()
                    .filter_map(|t| t.as_str().map(str::to_string))
                    .collect()
            })
            .unwrap_or_default();

        result.push(PluginModelDto {
            id,
            name,
            category,
            tags,
        });
    }

    result.sort_by(|a, b| a.id.cmp(&b.id));
    Ok(result)
}

pub fn yaml_to_manifest_json(yaml: &str) -> Result<(String, ProviderManifestYaml), AppError> {
    let parsed: ProviderManifestYaml = serde_yaml::from_str(yaml)
        .map_err(|e| AppError::Validation(format!("invalid provider YAML: {e}")))?;

    if parsed.plugin_type != "model_provider" {
        return Err(AppError::Validation(format!(
            "unsupported plugin type '{}', expected model_provider",
            parsed.plugin_type
        )));
    }

    if parsed.name.trim().is_empty() {
        return Err(AppError::Validation(
            "manifest name must not be empty".into(),
        ));
    }

    if parsed.models.is_empty() {
        return Err(AppError::Validation(
            "manifest must define at least one model".into(),
        ));
    }

    let mut manifest_value = serde_json::json!({
        "name": parsed.name,
        "display_name": parsed.display_name,
        "type": parsed.plugin_type,
        "version": parsed.version,
        "category": "llm",
        "description": parsed.description,
        "credentials": parsed.credentials,
        "models": parsed.models.iter().map(|m| serde_json::json!({
            "id": m.id,
            "name": m.name,
            "category": m.category,
            "tags": m.tags.clone().unwrap_or_default(),
        })).collect::<Vec<_>>(),
        "embedding": parsed.embedding,
    });

    if let Some(compat) = &parsed.compat {
        manifest_value["compat"] = serde_json::json!({
            "backend": compat.backend,
            "daemon": compat.daemon,
        });
    }

    let manifest_json = serde_json::to_string(&manifest_value)
        .map_err(|e| AppError::Validation(format!("failed to serialize manifest: {e}")))?;

    Ok((manifest_json, parsed))
}

pub fn slug_from_provider_name(name: &str) -> String {
    format!("yawm:{}", name.trim().to_lowercase())
}

/// Built-in model provider manifests embedded at compile time from `backend/providers/`.
#[derive(Debug, Clone)]
pub struct BuiltinProviderEntry {
    pub slug: &'static str,
    pub yaml: &'static str,
}

pub const BUILTIN_PROVIDER_ENTRIES: &[BuiltinProviderEntry] = &[
    BuiltinProviderEntry {
        slug: "yawm:openai",
        yaml: include_str!("../../../../providers/openai.yaml"),
    },
    BuiltinProviderEntry {
        slug: "yawm:anthropic",
        yaml: include_str!("../../../../providers/anthropic.yaml"),
    },
    BuiltinProviderEntry {
        slug: "yawm:google-gemini",
        yaml: include_str!("../../../../providers/google-gemini.yaml"),
    },
    BuiltinProviderEntry {
        slug: "yawm:mistral",
        yaml: include_str!("../../../../providers/mistral.yaml"),
    },
    BuiltinProviderEntry {
        slug: "yawm:cohere",
        yaml: include_str!("../../../../providers/cohere.yaml"),
    },
    BuiltinProviderEntry {
        slug: "yawm:voyage-ai",
        yaml: include_str!("../../../../providers/voyage-ai.yaml"),
    },
    BuiltinProviderEntry {
        slug: "yawm:jina-ai",
        yaml: include_str!("../../../../providers/jina-ai.yaml"),
    },
];

pub fn builtin_provider_yaml(slug: &str) -> Option<&'static str> {
    BUILTIN_PROVIDER_ENTRIES
        .iter()
        .find(|e| e.slug == slug)
        .map(|e| e.yaml)
}

/// Manifest JSON served to clients. Prefers pinned catalog version when available in embedded
/// builtins; otherwise uses stored `manifest_json`.
pub fn effective_manifest_json(plugin: &Plugin) -> Result<String, AppError> {
    if let Some(yaml) = builtin_provider_yaml(plugin.slug.as_str()) {
        let (json, parsed) = yaml_to_manifest_json(yaml)?;
        if parsed.version == plugin.pinned_version {
            return Ok(json);
        }
    }
    Ok(plugin.manifest_json.clone())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_builtin_with_embedding_models_declares_a_protocol() {
        for entry in BUILTIN_PROVIDER_ENTRIES {
            let (json, parsed) = yaml_to_manifest_json(entry.yaml).unwrap();
            let has_embedding_model = parsed
                .models
                .iter()
                .any(|model| model.category == "embedding");
            if has_embedding_model {
                let manifest: Value = serde_json::from_str(&json).unwrap();
                assert!(
                    manifest["embedding"]["protocol"].is_string(),
                    "{}",
                    entry.slug
                );
                assert!(
                    manifest["embedding"]["endpoint"].is_string(),
                    "{}",
                    entry.slug
                );
            }
        }
    }
}
