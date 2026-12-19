use async_trait::async_trait;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;

#[derive(Debug, Clone)]
pub struct TempStoredFile {
    pub uuid: Uuid,
    pub file_name: String,
    pub mime_type: String,
    pub size_bytes: u64,
}

#[derive(Debug, Clone)]
pub struct TempFileData {
    pub metadata: TempStoredFile,
    pub bytes: Vec<u8>,
}

#[async_trait]
pub trait TempFileStore: Send + Sync {
    async fn store(
        &self,
        file_name: String,
        mime_type: String,
        bytes: Vec<u8>,
    ) -> Result<TempStoredFile, AppError>;

    async fn read(&self, uuid: Uuid) -> Result<TempFileData, AppError>;
}
