use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::services::document_parser::DocumentParser;
use crate::application::ports::services::temp_file_store::TempFileStore;

pub struct ParseDocumentQuery {
    pub file_uuid: Uuid,
}

impl Query for ParseDocumentQuery {}

pub struct ParseDocumentQueryHandler {
    temp_file_store: Arc<dyn TempFileStore>,
    document_parser: Arc<dyn DocumentParser>,
}

impl ParseDocumentQueryHandler {
    pub fn new(
        temp_file_store: Arc<dyn TempFileStore>,
        document_parser: Arc<dyn DocumentParser>,
    ) -> Self {
        Self { temp_file_store, document_parser }
    }
}

#[async_trait]
impl QueryHandler<ParseDocumentQuery> for ParseDocumentQueryHandler {
    type Output = String;

    async fn handle(&self, query: ParseDocumentQuery) -> Result<Self::Output, AppError> {
        let file = self.temp_file_store.read(query.file_uuid).await?;
        self.document_parser.parse(file).await
    }
}
