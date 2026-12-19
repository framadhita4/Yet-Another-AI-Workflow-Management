use async_trait::async_trait;

use crate::application::errors::app_error::AppError;
use super::temp_file_store::TempFileData;

#[async_trait]
pub trait DocumentParser: Send + Sync {
    async fn parse(&self, file: TempFileData) -> Result<String, AppError>;
}
