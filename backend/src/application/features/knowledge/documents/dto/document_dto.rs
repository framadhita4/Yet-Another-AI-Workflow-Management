use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::domain::entities::knowledge_document::KnowledgeDocument;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KnowledgeDocumentDto {
    pub uuid: Uuid,
    pub collection_uuid: Uuid,
    pub file_name: String,
    pub mime_type: String,
    pub size_bytes: i64,
    pub chunk_count: i32,
    pub status: String,
    pub error_message: Option<String>,
    pub uploaded_at: DateTime<Utc>,
}

impl From<KnowledgeDocument> for KnowledgeDocumentDto {
    fn from(doc: KnowledgeDocument) -> Self {
        Self {
            uuid: doc.uuid,
            collection_uuid: doc.collection_uuid,
            file_name: doc.file_name,
            mime_type: doc.mime_type,
            size_bytes: doc.size_bytes,
            chunk_count: doc.chunk_count,
            status: doc.status.as_str().to_string(),
            error_message: doc.error_message,
            uploaded_at: doc.uploaded_at,
        }
    }
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UploadDocumentRequestDto {
    pub collection_uuid: Uuid,
    pub file_name: String,
    pub mime_type: String,
    pub size_bytes: i64,
    pub temp_file_uuid: Uuid,
}
