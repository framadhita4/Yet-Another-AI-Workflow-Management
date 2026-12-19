mod generation;
mod validation;

use std::sync::Arc;

use async_trait::async_trait;

use self::generation::generate_preview;
use self::validation::validate_preview_chunking_params;
use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::chunking::dto::preview_chunks_dto::{
    PreviewChunksRequestDto, PreviewChunksResponseDto, PreviewSourceKindDto,
};
use crate::application::features::knowledge::chunking::preprocessing::preprocess_text;
use crate::application::features::knowledge::source::extract_text::extract_text_from_temp_file;
use crate::application::ports::services::temp_file_store::TempFileStore;

#[derive(Debug, Clone)]
pub struct PreviewChunksQuery {
    pub request: PreviewChunksRequestDto,
}

impl Query for PreviewChunksQuery {}

pub struct PreviewChunksQueryHandler {
    temp_file_store: Arc<dyn TempFileStore>,
}

impl PreviewChunksQueryHandler {
    pub fn new(temp_file_store: Arc<dyn TempFileStore>) -> Self {
        Self { temp_file_store }
    }

    async fn source_text(&self, request: &PreviewChunksRequestDto) -> Result<String, AppError> {
        match request.source_kind {
            PreviewSourceKindDto::Text => request
                .text
                .clone()
                .ok_or_else(|| AppError::Validation("text is required for text preview".into())),
            PreviewSourceKindDto::File => {
                let file_uuid = request.file_uuid.ok_or_else(|| {
                    AppError::Validation("file_uuid is required for file preview".into())
                })?;
                extract_text_from_temp_file(self.temp_file_store.read(file_uuid).await?)
            }
        }
    }
}

#[async_trait]
impl QueryHandler<PreviewChunksQuery> for PreviewChunksQueryHandler {
    type Output = PreviewChunksResponseDto;

    async fn handle(&self, query: PreviewChunksQuery) -> Result<Self::Output, AppError> {
        let request = query.request;
        validate_preview_chunking_params(&request)?;
        let source = self.source_text(&request).await?;
        let processed = preprocess_text(
            &source,
            request.replace_consecutive_spaces,
            request.remove_urls_and_emails,
            request.preserve_structure,
        );
        if processed.trim().is_empty() {
            return Err(AppError::Validation(
                "preview source must not be empty".into(),
            ));
        }
        Ok(generate_preview(processed.trim(), &request))
    }
}
