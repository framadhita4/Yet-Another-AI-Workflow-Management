use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::domain::entities::plugin::{PluginType, SignatureStatus};
use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone, PartialEq)]
pub enum PublishStatus {
    Published,
    Draft,
    Archived,
}

impl PublishStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            PublishStatus::Published => "published",
            PublishStatus::Draft => "draft",
            PublishStatus::Archived => "archived",
        }
    }
}

impl TryFrom<&str> for PublishStatus {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "published" => Ok(PublishStatus::Published),
            "draft" => Ok(PublishStatus::Draft),
            "archived" => Ok(PublishStatus::Archived),
            other => Err(DomainError::Validation(format!(
                "unknown publish status: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone)]
pub struct CatalogPlugin {
    pub uuid: Uuid,
    pub slug: String,
    pub plugin_type: PluginType,
    pub display_name: String,
    pub category: String,
    pub current_version: String,
    pub publish_status: PublishStatus,
    pub author: String,
    pub description: Option<String>,
    pub is_signed: bool,
    pub signature_status: SignatureStatus,
    pub manifest_json: String,
    pub created_at: DateTime<Utc>,
}

impl CatalogPlugin {
    #[allow(clippy::too_many_arguments)]
    pub fn new(
        uuid: Uuid,
        slug: String,
        plugin_type: PluginType,
        display_name: String,
        category: String,
        current_version: String,
        publish_status: PublishStatus,
        author: String,
        description: Option<String>,
        is_signed: bool,
        signature_status: SignatureStatus,
        manifest_json: String,
        created_at: DateTime<Utc>,
    ) -> Result<Self, DomainError> {
        if slug.trim().is_empty() {
            return Err(DomainError::Validation("catalog slug must not be empty".into()));
        }
        if display_name.trim().is_empty() {
            return Err(DomainError::Validation(
                "catalog display_name must not be empty".into(),
            ));
        }
        if current_version.trim().is_empty() {
            return Err(DomainError::Validation(
                "catalog current_version must not be empty".into(),
            ));
        }

        Ok(Self {
            uuid,
            slug: slug.trim().to_lowercase(),
            plugin_type,
            display_name: display_name.trim().to_string(),
            category: category.trim().to_lowercase(),
            current_version: current_version.trim().to_string(),
            publish_status,
            author: author.trim().to_string(),
            description,
            is_signed,
            signature_status,
            manifest_json,
            created_at,
        })
    }
}
