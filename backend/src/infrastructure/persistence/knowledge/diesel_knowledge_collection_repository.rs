use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::domain::entities::audit::AuditFields;
use crate::domain::entities::knowledge_collection::KnowledgeCollection;
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::knowledge_collections;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = knowledge_collections)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct CollectionRow {
    id: i64,
    uuid: Uuid,
    name: String,
    description: Option<String>,
    rag_config: serde_json::Value,
    created_at: DateTime<Utc>,
    created_by: String,
    updated_at: Option<DateTime<Utc>>,
    updated_by: Option<String>,
    deleted_at: Option<DateTime<Utc>>,
    deleted_by: Option<String>,
}

#[derive(Insertable)]
#[diesel(table_name = knowledge_collections)]
struct NewCollectionRow<'a> {
    uuid: Uuid,
    name: &'a str,
    description: Option<&'a str>,
    rag_config: serde_json::Value,
    created_at: DateTime<Utc>,
    created_by: &'a str,
}

fn row_to_entity(row: CollectionRow) -> KnowledgeCollection {
    KnowledgeCollection {
        uuid: row.uuid,
        name: row.name,
        description: row.description,
        rag_config: row.rag_config.to_string(),
        audit: AuditFields {
            created_at: row.created_at,
            created_by: row.created_by,
            updated_at: row.updated_at,
            updated_by: row.updated_by,
            deleted_at: row.deleted_at,
            deleted_by: row.deleted_by,
        },
    }
}

pub struct DieselKnowledgeCollectionRepository {
    pool: Arc<DbPool>,
}

impl DieselKnowledgeCollectionRepository {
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
impl KnowledgeCollectionRepository for DieselKnowledgeCollectionRepository {
    async fn list(&self) -> Result<Vec<KnowledgeCollection>, AppError> {
        let mut conn = self.get_conn().await?;
        let rows: Vec<CollectionRow> = knowledge_collections::table
            .filter(knowledge_collections::deleted_at.is_null())
            .order(knowledge_collections::created_at.desc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(row_to_entity).collect())
    }

    async fn get_by_uuid(&self, uuid: Uuid) -> Result<Option<KnowledgeCollection>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<CollectionRow> = knowledge_collections::table
            .filter(knowledge_collections::uuid.eq(uuid))
            .filter(knowledge_collections::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.map(row_to_entity))
    }

    async fn insert(
        &self,
        collection: &KnowledgeCollection,
    ) -> Result<KnowledgeCollection, AppError> {
        let mut conn = self.get_conn().await?;
        let rag_config = serde_json::from_str::<serde_json::Value>(&collection.rag_config)
            .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));

        let new_row = NewCollectionRow {
            uuid: collection.uuid,
            name: &collection.name,
            description: collection.description.as_deref(),
            rag_config,
            created_at: collection.audit.created_at,
            created_by: &collection.audit.created_by,
        };

        let row: CollectionRow = diesel::insert_into(knowledge_collections::table)
            .values(&new_row)
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row_to_entity(row))
    }

    async fn update(&self, collection: &KnowledgeCollection) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let rag_config = serde_json::from_str::<serde_json::Value>(&collection.rag_config)
            .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));

        let count = diesel::update(
            knowledge_collections::table
                .filter(knowledge_collections::uuid.eq(collection.uuid))
                .filter(knowledge_collections::deleted_at.is_null()),
        )
        .set((
            knowledge_collections::name.eq(&collection.name),
            knowledge_collections::description.eq(collection.description.as_deref()),
            knowledge_collections::rag_config.eq(rag_config),
            knowledge_collections::updated_at.eq(collection.audit.updated_at),
            knowledge_collections::updated_by.eq(collection.audit.updated_by.as_deref()),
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
            knowledge_collections::table
                .filter(knowledge_collections::uuid.eq(uuid))
                .filter(knowledge_collections::deleted_at.is_null()),
        )
        .set((
            knowledge_collections::deleted_at.eq(Some(Utc::now())),
            knowledge_collections::deleted_by.eq(Some(deleted_by)),
            knowledge_collections::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        if count == 0 {
            return Err(AppError::NotFound);
        }
        Ok(())
    }
}
