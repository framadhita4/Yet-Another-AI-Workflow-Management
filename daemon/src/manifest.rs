use std::path::{Path, PathBuf};

use serde::Deserialize;

#[derive(Debug, Deserialize, Clone)]
pub(crate) struct PluginManifest {
    #[serde(default)]
    #[allow(dead_code)]
    pub(crate) name: String,
    #[serde(rename = "type", default)]
    pub(crate) plugin_type: String,
    #[serde(default)]
    pub(crate) runtime: String,
    pub(crate) entry_point: String,
}

pub(crate) fn is_model_only(m: &PluginManifest) -> bool {
    m.plugin_type == "model_provider"
}

fn manifest_path(root: &Path) -> PathBuf {
    root.join("plugin.yaml")
}

pub(crate) async fn read_manifest(root: &Path) -> anyhow::Result<PluginManifest> {
    let bytes = tokio::fs::read(manifest_path(root)).await?;
    let m: PluginManifest = serde_yaml::from_slice(&bytes)?;
    Ok(m)
}
