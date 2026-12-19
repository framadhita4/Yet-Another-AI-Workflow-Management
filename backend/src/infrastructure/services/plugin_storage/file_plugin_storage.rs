use std::path::PathBuf;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::services::plugin_package_store::PluginPackageStore;

/// Persists .tpkg bytes under `{base}/{plugin_uuid}/package.tpkg`
pub struct FilePluginStorage {
    base: PathBuf,
}

impl FilePluginStorage {
    pub fn new(base: impl Into<PathBuf>) -> Self {
        Self { base: base.into() }
    }

    /// Writes package bytes; returns the absolute path to the stored file.
    pub async fn store_package(
        &self,
        plugin_uuid: Uuid,
        bytes: &[u8],
    ) -> Result<String, std::io::Error> {
        let dir = self.base.join(plugin_uuid.to_string());
        tokio::fs::create_dir_all(&dir).await?;
        let path = dir.join("package.tpkg");
        tokio::fs::write(&path, bytes).await?;
        let canonical = path.canonicalize()?;
        Ok(canonical.to_string_lossy().into_owned())
    }
}

#[async_trait]
impl PluginPackageStore for FilePluginStorage {
    async fn store_package(&self, plugin_uuid: Uuid, bytes: &[u8]) -> Result<String, AppError> {
        Self::store_package(self, plugin_uuid, bytes)
            .await
            .map_err(|e| AppError::Infra(anyhow::Error::new(e)))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn stores_under_uuid_dir() {
        let tmp = std::env::temp_dir().join(format!("yawm-test-{}", Uuid::new_v4()));
        let id = Uuid::new_v4();
        let s = FilePluginStorage::new(&tmp);
        s.store_package(id, b"hello").await.expect("store");
        let p = tmp.join(id.to_string()).join("package.tpkg");
        let got = std::fs::read(&p).unwrap();
        assert_eq!(got, b"hello");
        let _ = std::fs::remove_dir_all(&tmp);
    }
}
