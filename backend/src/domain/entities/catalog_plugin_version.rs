use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone, PartialEq)]
pub enum VersionStatus {
    Published,
    Yanked,
    Draft,
}

impl VersionStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            VersionStatus::Published => "published",
            VersionStatus::Yanked => "yanked",
            VersionStatus::Draft => "draft",
        }
    }
}

impl TryFrom<&str> for VersionStatus {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "published" => Ok(VersionStatus::Published),
            "yanked" => Ok(VersionStatus::Yanked),
            "draft" => Ok(VersionStatus::Draft),
            other => Err(DomainError::Validation(format!(
                "unknown version status: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone)]
pub struct CatalogPluginVersion {
    pub uuid: Uuid,
    pub plugin_slug: String,
    pub version: String,
    pub manifest_json: String,
    pub manifest_hash: String,
    pub release_notes: Option<String>,
    pub min_backend_version: Option<String>,
    pub min_daemon_version: Option<String>,
    pub version_status: VersionStatus,
    pub published_at: DateTime<Utc>,
}

impl CatalogPluginVersion {
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        plugin_slug: String,
        version: String,
        manifest_json: String,
        manifest_hash: String,
        release_notes: Option<String>,
        min_backend_version: Option<String>,
        min_daemon_version: Option<String>,
        version_status: VersionStatus,
    ) -> Result<Self, DomainError> {
        if plugin_slug.trim().is_empty() {
            return Err(DomainError::Validation(
                "plugin_slug must not be empty".into(),
            ));
        }
        if version.trim().is_empty() {
            return Err(DomainError::Validation("version must not be empty".into()));
        }
        if manifest_hash.trim().is_empty() {
            return Err(DomainError::Validation(
                "manifest_hash must not be empty".into(),
            ));
        }

        Ok(Self {
            uuid: Uuid::new_v4(),
            plugin_slug: plugin_slug.trim().to_lowercase(),
            version: version.trim().to_string(),
            manifest_json,
            manifest_hash,
            release_notes,
            min_backend_version,
            min_daemon_version,
            version_status,
            published_at: Utc::now(),
        })
    }
}
