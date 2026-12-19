use sha2::{Digest, Sha256};

use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::provider_manifest::{
    slug_from_provider_name, yaml_to_manifest_json, ProviderManifestYaml,
};
use crate::domain::entities::catalog_plugin::{CatalogPlugin, PublishStatus};
use crate::domain::entities::catalog_plugin_version::{CatalogPluginVersion, VersionStatus};
use crate::domain::entities::plugin::{PluginType, SignatureStatus};

pub fn manifest_hash(manifest_json: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(manifest_json.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn catalog_entry_from_yaml(
    slug: &str,
    yaml: &str,
) -> Result<(CatalogPlugin, CatalogPluginVersion), AppError> {
    let (manifest_json, parsed) = yaml_to_manifest_json(yaml)?;
    build_catalog_from_parsed(slug, &manifest_json, &parsed)
}

pub fn build_catalog_from_parsed(
    slug: &str,
    manifest_json: &str,
    parsed: &ProviderManifestYaml,
) -> Result<(CatalogPlugin, CatalogPluginVersion), AppError> {
    let plugin_type = PluginType::try_from(parsed.plugin_type.as_str())
        .map_err(|e| AppError::Validation(e.to_string()))?;

    let expected_slug = slug_from_provider_name(&parsed.name);
    if slug != expected_slug {
        return Err(AppError::Validation(format!(
            "slug '{slug}' does not match manifest name (expected '{expected_slug}')"
        )));
    }

    let hash = manifest_hash(manifest_json);

    let version = CatalogPluginVersion::new(
        slug.to_string(),
        parsed.version.clone(),
        manifest_json.to_string(),
        hash,
        None,
        parsed.compat_backend(),
        parsed.compat_daemon(),
        VersionStatus::Published,
    )
    .map_err(AppError::Domain)?;

    let plugin = CatalogPlugin::new(
        uuid::Uuid::new_v4(),
        slug.to_string(),
        plugin_type,
        parsed.display_name.clone(),
        "llm".to_string(),
        parsed.version.clone(),
        PublishStatus::Published,
        "tidepool".to_string(),
        parsed.description.clone(),
        true,
        SignatureStatus::Verified,
        manifest_json.to_string(),
        chrono::Utc::now(),
    )
    .map_err(AppError::Domain)?;

    Ok((plugin, version))
}
