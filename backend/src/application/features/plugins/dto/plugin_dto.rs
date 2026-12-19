use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

use crate::application::features::plugins::provider_manifest::effective_manifest_json;
use crate::domain::entities::plugin::Plugin;

#[derive(Debug, Serialize)]
pub struct PluginVersionStatusDto {
    pub pinned_version: String,
    pub catalog_current_version: Option<String>,
    pub update_available: bool,
    pub install_status: String,
    pub auto_update_mode: String,
    pub last_checked_at: Option<DateTime<Utc>>,
    pub last_error: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct PluginDto {
    pub uuid: Uuid,
    pub slug: String,
    pub version: String,
    pub pinned_version: String,
    pub manifest_json: serde_json::Value,
    pub plugin_type: String,
    pub category: String,
    pub is_signed: bool,
    pub signature_status: String,
    pub is_enabled: bool,
    pub install_source: String,
    pub install_status: String,
    pub auto_update_mode: String,
    pub installed_by: String,
    pub installed_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
    pub version_status: PluginVersionStatusDto,
}

impl PluginDto {
    pub fn from_plugin_with_catalog(
        p: Plugin,
        catalog_current_version: Option<String>,
        update_available: bool,
    ) -> Self {
        let manifest_str = effective_manifest_json(&p).unwrap_or_else(|_| p.manifest_json.clone());
        let manifest_json = serde_json::from_str(&manifest_str).unwrap_or_else(|_| {
            serde_json::from_str(&p.manifest_json)
                .unwrap_or_else(|_| serde_json::Value::Object(serde_json::Map::new()))
        });

        let version_status = PluginVersionStatusDto {
            pinned_version: p.pinned_version.clone(),
            catalog_current_version,
            update_available,
            install_status: p.install_status.as_str().to_string(),
            auto_update_mode: p.auto_update_mode.as_str().to_string(),
            last_checked_at: p.last_checked_at,
            last_error: p.last_error.clone(),
        };

        Self {
            uuid: p.uuid,
            slug: p.slug,
            version: p.version.clone(),
            pinned_version: p.pinned_version,
            manifest_json,
            plugin_type: p.plugin_type.as_str().to_string(),
            category: p.category,
            is_signed: p.is_signed,
            signature_status: p.signature_status.as_str().to_string(),
            is_enabled: p.is_enabled,
            install_source: p.install_source.as_str().to_string(),
            install_status: p.install_status.as_str().to_string(),
            auto_update_mode: p.auto_update_mode.as_str().to_string(),
            installed_by: p.installed_by,
            installed_at: p.installed_at,
            created_at: p.audit.created_at,
            version_status,
        }
    }
}

impl From<Plugin> for PluginDto {
    fn from(p: Plugin) -> Self {
        Self::from_plugin_with_catalog(p, None, false)
    }
}
