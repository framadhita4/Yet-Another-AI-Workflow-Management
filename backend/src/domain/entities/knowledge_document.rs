use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::domain::entities::audit::AuditFields;
use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone, PartialEq)]
pub enum KnowledgeDocumentStatus {
    Processing,
    Ready,
    Failed,
}

impl KnowledgeDocumentStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Processing => "processing",
            Self::Ready => "ready",
            Self::Failed => "failed",
        }
    }
}

impl TryFrom<&str> for KnowledgeDocumentStatus {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "processing" => Ok(Self::Processing),
            "ready" => Ok(Self::Ready),
            "failed" => Ok(Self::Failed),
            other => Err(DomainError::Validation(format!(
                "unknown document status: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone)]
pub struct KnowledgeDocument {
    pub uuid: Uuid,
    pub collection_uuid: Uuid,
    pub file_name: String,
    pub mime_type: String,
    pub size_bytes: i64,
    pub chunk_count: i32,
    pub status: KnowledgeDocumentStatus,
    pub error_message: Option<String>,
    pub uploaded_at: DateTime<Utc>,
    pub audit: AuditFields,
}

impl KnowledgeDocument {
    pub fn new(
        collection_uuid: Uuid,
        file_name: String,
        mime_type: String,
        size_bytes: i64,
        created_by: String,
    ) -> Result<Self, DomainError> {
        if file_name.trim().is_empty() {
            return Err(DomainError::Validation(
                "document file_name must not be empty".into(),
            ));
        }

        let audit = AuditFields::new(created_by)?;

        Ok(Self {
            uuid: Uuid::new_v4(),
            collection_uuid,
            file_name: file_name.trim().to_string(),
            mime_type,
            size_bytes,
            chunk_count: 0,
            status: KnowledgeDocumentStatus::Processing,
            error_message: None,
            uploaded_at: Utc::now(),
            audit,
        })
    }

    pub fn mark_ready(&mut self, chunk_count: i32, updated_by: &str) {
        self.status = KnowledgeDocumentStatus::Ready;
        self.chunk_count = chunk_count;
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
    }

    pub fn mark_failed(&mut self, error: String, updated_by: &str) {
        self.status = KnowledgeDocumentStatus::Failed;
        self.error_message = Some(error);
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
    }

    pub fn soft_delete(&mut self, deleted_by: &str) {
        self.audit.soft_delete(deleted_by);
    }
}
