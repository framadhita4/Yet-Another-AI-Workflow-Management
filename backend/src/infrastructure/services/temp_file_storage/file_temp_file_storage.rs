use std::path::{Path, PathBuf};

use async_trait::async_trait;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::services::temp_file_store::{
    TempFileData, TempFileStore, TempStoredFile,
};

const CONTENT_FILE_NAME: &str = "content.bin";
const METADATA_FILE_NAME: &str = "metadata.json";

#[derive(Debug, Clone)]
pub struct FileTempFileStorage {
    base: PathBuf,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
struct StoredMetadata {
    uuid: Uuid,
    file_name: String,
    mime_type: String,
    size_bytes: u64,
}

impl FileTempFileStorage {
    pub fn new(base: impl Into<PathBuf>) -> Self {
        Self { base: base.into() }
    }

    fn file_dir(&self, uuid: Uuid) -> PathBuf {
        self.base.join(uuid.to_string())
    }

    async fn write_metadata(path: &Path, metadata: &StoredMetadata) -> Result<(), AppError> {
        let bytes = serde_json::to_vec(metadata).map_err(|e| AppError::Infra(e.into()))?;
        tokio::fs::write(path, bytes)
            .await
            .map_err(|e| AppError::Infra(e.into()))
    }

    async fn read_metadata(path: &Path) -> Result<StoredMetadata, AppError> {
        let bytes = tokio::fs::read(path)
            .await
            .map_err(|e| map_read_error(e, "temporary upload metadata not found"))?;
        serde_json::from_slice(&bytes).map_err(|e| AppError::Infra(e.into()))
    }
}

#[async_trait]
impl TempFileStore for FileTempFileStorage {
    async fn store(
        &self,
        file_name: String,
        mime_type: String,
        bytes: Vec<u8>,
    ) -> Result<TempStoredFile, AppError> {
        let uuid = Uuid::new_v4();
        let dir = self.file_dir(uuid);
        tokio::fs::create_dir_all(&dir)
            .await
            .map_err(|e| AppError::Infra(e.into()))?;

        let metadata = StoredMetadata {
            uuid,
            file_name,
            mime_type,
            size_bytes: bytes.len() as u64,
        };

        tokio::fs::write(dir.join(CONTENT_FILE_NAME), bytes)
            .await
            .map_err(|e| AppError::Infra(e.into()))?;
        Self::write_metadata(&dir.join(METADATA_FILE_NAME), &metadata).await?;

        Ok(metadata.into())
    }

    async fn read(&self, uuid: Uuid) -> Result<TempFileData, AppError> {
        let dir = self.file_dir(uuid);
        let metadata = Self::read_metadata(&dir.join(METADATA_FILE_NAME)).await?;
        let bytes = tokio::fs::read(dir.join(CONTENT_FILE_NAME))
            .await
            .map_err(|e| map_read_error(e, "temporary upload content not found"))?;

        Ok(TempFileData {
            metadata: metadata.into(),
            bytes,
        })
    }
}

impl From<StoredMetadata> for TempStoredFile {
    fn from(value: StoredMetadata) -> Self {
        Self {
            uuid: value.uuid,
            file_name: value.file_name,
            mime_type: value.mime_type,
            size_bytes: value.size_bytes,
        }
    }
}

fn map_read_error(err: std::io::Error, message: &str) -> AppError {
    if err.kind() == std::io::ErrorKind::NotFound {
        AppError::NotFound
    } else {
        AppError::Infra(anyhow::anyhow!("{message}: {err}"))
    }
}
