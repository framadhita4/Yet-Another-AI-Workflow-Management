use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;
use crate::domain::entities::audit::AuditFields;
use crate::domain::entities::knowledge_document::{KnowledgeDocument, KnowledgeDocumentStatus};
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::knowledge_documents;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = knowledge_documents)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct DocumentRow {
    id: i64,
    uuid: Uuid,
    collection_uuid: Uuid,
    file_name: String,
    mime_type: String,
    size_bytes: i64,
    chunk_count: i32,
    status: String,
    error_message: Option<String>,
    uploaded_at: DateTime<Utc>,
    created_at: DateTime<Utc>,
    created_by: String,
    updated_at: Option<DateTime<Utc>>,
    updated_by: Option<String>,
    deleted_at: Option<DateTime<Utc>>,
    deleted_by: Option<String>,
}

#[derive(Insertable)]
#[diesel(table_name = knowledge_documents)]
struct NewDocumentRow<'a> {
    uuid: Uuid,
    collection_uuid: Uuid,
    file_name: &'a str,
    mime_type: &'a str,
    size_bytes: i64,
    chunk_count: i32,
    status: &'a str,
    error_message: Option<&'a str>,
    uploaded_at: DateTime<Utc>,
    created_at: DateTime<Utc>,
    created_by: &'a str,
}

fn row_to_entity(row: DocumentRow) -> Result<KnowledgeDocument, AppError> {
    let status =
        KnowledgeDocumentStatus::try_from(row.status.as_str()).map_err(AppError::Domain)?;

    Ok(KnowledgeDocument {
        uuid: row.uuid,
        collection_uuid: row.collection_uuid,
        file_name: row.file_name,
        mime_type: row.mime_type,
        size_bytes: row.size_bytes,
        chunk_count: row.chunk_count,
        status,
        error_message: row.error_message,
        uploaded_at: row.uploaded_at,
        audit: AuditFields {
            created_at: row.created_at,
            created_by: row.created_by,
            updated_at: row.updated_at,
            updated_by: row.updated_by,
            deleted_at: row.deleted_at,
            deleted_by: row.deleted_by,
        },
    })
}

pub struct DieselKnowledgeDocumentRepository {
    pool: Arc<DbPool>,
}

impl DieselKnowledgeDocumentRepository {
    pub fn new(pool: Arc<DbPool>) -> Self {
        Self { pool }
    }

    async fn get_conn(
        &self,
    ) -> Result<
        diesel_async::pooled_connection::deadpool::Object<diesel_async::AsyncPgConnection>,
        AppError,
    > {
        self.pool.get().await.map_err(|e| {
            AppError::Infra(anyhow::anyhow!(
                "Failed to obtain database connection from pool: {e}"
            ))
        })
    }
}

#[async_trait]
impl KnowledgeDocumentRepository for DieselKnowledgeDocumentRepository {
    async fn list_by_collection(
        &self,
        collection_uuid: Uuid,
    ) -> Result<Vec<KnowledgeDocument>, AppError> {
        let mut conn = self.get_conn().await?;
        let rows: Vec<DocumentRow> = knowledge_documents::table
            .filter(knowledge_documents::collection_uuid.eq(collection_uuid))
            .filter(knowledge_documents::deleted_at.is_null())
            .order(knowledge_documents::uploaded_at.desc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        rows.into_iter().map(row_to_entity).collect()
    }

    async fn get_by_uuid(&self, uuid: Uuid) -> Result<Option<KnowledgeDocument>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<DocumentRow> = knowledge_documents::table
            .filter(knowledge_documents::uuid.eq(uuid))
            .filter(knowledge_documents::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row.map(row_to_entity).transpose()
    }

    async fn insert(&self, document: &KnowledgeDocument) -> Result<KnowledgeDocument, AppError> {
        let mut conn = self.get_conn().await?;
        let new_row = NewDocumentRow {
            uuid: document.uuid,
            collection_uuid: document.collection_uuid,
            file_name: &document.file_name,
            mime_type: &document.mime_type,
            size_bytes: document.size_bytes,
            chunk_count: document.chunk_count,
            status: document.status.as_str(),
            error_message: document.error_message.as_deref(),
            uploaded_at: document.uploaded_at,
            created_at: document.audit.created_at,
            created_by: &document.audit.created_by,
        };

        let row: DocumentRow = diesel::insert_into(knowledge_documents::table)
            .values(&new_row)
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row_to_entity(row)
    }

    async fn update_status(
        &self,
        uuid: Uuid,
        status: &str,
        chunk_count: i32,
        error_message: Option<&str>,
    ) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            knowledge_documents::table
                .filter(knowledge_documents::uuid.eq(uuid))
                .filter(knowledge_documents::deleted_at.is_null()),
        )
        .set((
            knowledge_documents::status.eq(status),
            knowledge_documents::chunk_count.eq(chunk_count),
            knowledge_documents::error_message.eq(error_message),
            knowledge_documents::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        if count == 0 {
            return Err(AppError::NotFound);
        }
        Ok(())
    }

    async fn soft_delete(&self, uuid: Uuid, deleted_by: &str) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            knowledge_documents::table
                .filter(knowledge_documents::uuid.eq(uuid))
                .filter(knowledge_documents::deleted_at.is_null()),
        )
        .set((
            knowledge_documents::deleted_at.eq(Some(Utc::now())),
            knowledge_documents::deleted_by.eq(Some(deleted_by)),
            knowledge_documents::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        if count == 0 {
            return Err(AppError::NotFound);
        }
        Ok(())
    }

    async fn count_by_collection(&self, collection_uuid: Uuid) -> Result<i64, AppError> {
        let mut conn = self.get_conn().await?;
        let count: i64 = knowledge_documents::table
            .filter(knowledge_documents::collection_uuid.eq(collection_uuid))
            .filter(knowledge_documents::deleted_at.is_null())
            .count()
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(count)
    }
}
