use async_trait::async_trait;

use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::source::extract_text::extract_text_from_temp_file;
use crate::application::ports::services::document_parser::DocumentParser;
use crate::application::ports::services::temp_file_store::TempFileData;

#[derive(Default, Clone)]
pub struct DefaultDocumentParser;

impl DefaultDocumentParser {
    pub fn new() -> Self {
        Self
    }
}

#[async_trait]
impl DocumentParser for DefaultDocumentParser {
    async fn parse(&self, file: TempFileData) -> Result<String, AppError> {
        extract_text_from_temp_file(file)
    }
}
