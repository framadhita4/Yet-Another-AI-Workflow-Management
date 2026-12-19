use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use pgvector::Vector;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::knowledge_chunk_repository::{
    KnowledgeChunkRepository, ScoredChunk,
};
use crate::domain::entities::knowledge_chunk::KnowledgeChunk;
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::knowledge_chunks;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = knowledge_chunks)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct ChunkRow {
    id: i64,
    uuid: Uuid,
    document_uuid: Uuid,
    collection_uuid: Uuid,
    ordinal: i32,
    content: String,
    metadata: serde_json::Value,
    embedding: Option<Vector>,
    created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, QueryableByName)]
struct ScoredChunkRow {
    #[diesel(sql_type = diesel::sql_types::Uuid)]
    uuid: Uuid,
    #[diesel(sql_type = diesel::sql_types::Uuid)]
    document_uuid: Uuid,
    #[diesel(sql_type = diesel::sql_types::Uuid)]
    collection_uuid: Uuid,
    #[diesel(sql_type = diesel::sql_types::Int4)]
    ordinal: i32,
    #[diesel(sql_type = diesel::sql_types::Text)]
    content: String,
    #[diesel(sql_type = diesel::sql_types::Jsonb)]
    metadata: serde_json::Value,
    #[diesel(sql_type = diesel::sql_types::Timestamptz)]
    created_at: DateTime<Utc>,
    #[diesel(sql_type = diesel::sql_types::Float8)]
    score: f64,
}

#[derive(Insertable)]
#[diesel(table_name = knowledge_chunks)]
struct NewChunkRow<'a> {
    uuid: Uuid,
    document_uuid: Uuid,
    collection_uuid: Uuid,
    ordinal: i32,
    content: &'a str,
    metadata: serde_json::Value,
    embedding: Option<Vector>,
    created_at: DateTime<Utc>,
}

fn row_to_entity(row: ChunkRow) -> KnowledgeChunk {
    KnowledgeChunk {
        uuid: row.uuid,
        document_uuid: row.document_uuid,
        collection_uuid: row.collection_uuid,
        ordinal: row.ordinal,
        content: row.content,
        metadata: row.metadata.to_string(),
        embedding: None,
        created_at: row.created_at,
    }
}

fn scored_row_to_entity(row: ScoredChunkRow) -> ScoredChunk {
    ScoredChunk {
        chunk: KnowledgeChunk {
            uuid: row.uuid,
            document_uuid: row.document_uuid,
            collection_uuid: row.collection_uuid,
            ordinal: row.ordinal,
            content: row.content,
            metadata: row.metadata.to_string(),
            embedding: None,
            created_at: row.created_at,
        },
        score: row.score,
    }
}

pub struct DieselKnowledgeChunkRepository {
    pool: Arc<DbPool>,
}

impl DieselKnowledgeChunkRepository {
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
impl KnowledgeChunkRepository for DieselKnowledgeChunkRepository {
    async fn insert_batch(&self, chunks: &[KnowledgeChunk]) -> Result<(), AppError> {
        if chunks.is_empty() {
            return Ok(());
        }

        let mut conn = self.get_conn().await?;
        let new_rows: Vec<NewChunkRow> = chunks
            .iter()
            .map(|chunk| {
                let metadata = serde_json::from_str::<serde_json::Value>(&chunk.metadata)
                    .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));
                let embedding = chunk.embedding.as_ref().map(|e| Vector::from(e.clone()));

                NewChunkRow {
                    uuid: chunk.uuid,
                    document_uuid: chunk.document_uuid,
                    collection_uuid: chunk.collection_uuid,
                    ordinal: chunk.ordinal,
                    content: &chunk.content,
                    metadata,
                    embedding,
                    created_at: chunk.created_at,
                }
            })
            .collect();

        diesel::insert_into(knowledge_chunks::table)
            .values(&new_rows)
            .execute(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(())
    }

    async fn list_by_document(
        &self,
        document_uuid: Uuid,
    ) -> Result<Vec<KnowledgeChunk>, AppError> {
        let mut conn = self.get_conn().await?;
        let rows: Vec<ChunkRow> = knowledge_chunks::table
            .filter(knowledge_chunks::document_uuid.eq(document_uuid))
            .order(knowledge_chunks::ordinal.asc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(row_to_entity).collect())
    }

    async fn list_by_collection(
        &self,
        collection_uuid: Uuid,
    ) -> Result<Vec<KnowledgeChunk>, AppError> {
        let mut conn = self.get_conn().await?;
        let rows: Vec<ChunkRow> = knowledge_chunks::table
            .filter(knowledge_chunks::collection_uuid.eq(collection_uuid))
            .order(knowledge_chunks::ordinal.asc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(row_to_entity).collect())
    }

    async fn search_by_content(
        &self,
        collection_uuid: Uuid,
        query: &str,
        limit: i64,
    ) -> Result<Vec<KnowledgeChunk>, AppError> {
        let mut conn = self.get_conn().await?;
        let pattern = format!("%{query}%");
        let rows: Vec<ChunkRow> = knowledge_chunks::table
            .filter(knowledge_chunks::collection_uuid.eq(collection_uuid))
            .filter(knowledge_chunks::content.ilike(pattern))
            .order(knowledge_chunks::ordinal.asc())
            .limit(limit)
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(row_to_entity).collect())
    }

    async fn search_by_vector(
        &self,
        collection_uuid: Uuid,
        embedding: &[f32],
        limit: i64,
        score_threshold: Option<f64>,
    ) -> Result<Vec<ScoredChunk>, AppError> {
        let mut conn = self.get_conn().await?;
        let query_vec = Vector::from(embedding.to_vec());
        let threshold = score_threshold.unwrap_or(0.0);

        let rows: Vec<ScoredChunkRow> = diesel::sql_query(
            r#"
            SELECT uuid, document_uuid, collection_uuid, ordinal, content, metadata, created_at,
                   (1 - (embedding <=> $2))::float8 AS score
            FROM knowledge_chunks
            WHERE collection_uuid = $1
              AND embedding IS NOT NULL
              AND (1 - (embedding <=> $2)) >= $4
            ORDER BY embedding <=> $2 ASC
            LIMIT $3
            "#,
        )
        .bind::<diesel::sql_types::Uuid, _>(collection_uuid)
        .bind::<pgvector::sql_types::Vector, _>(query_vec)
        .bind::<diesel::sql_types::BigInt, _>(limit)
        .bind::<diesel::sql_types::Float8, _>(threshold)
        .load::<ScoredChunkRow>(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(scored_row_to_entity).collect())
    }

    async fn search_hybrid(
        &self,
        collection_uuid: Uuid,
        query: &str,
        embedding: &[f32],
        limit: i64,
        score_threshold: Option<f64>,
    ) -> Result<Vec<ScoredChunk>, AppError> {
        let mut conn = self.get_conn().await?;
        let query_vec = Vector::from(embedding.to_vec());
        let threshold = score_threshold.unwrap_or(0.0);

        let rows: Vec<ScoredChunkRow> = diesel::sql_query(
            r#"
            WITH vector_results AS (
                SELECT uuid, document_uuid, collection_uuid, ordinal, content, metadata, created_at,
                       ROW_NUMBER() OVER (ORDER BY embedding <=> $2 ASC) AS vector_rank,
                       (1 - (embedding <=> $2))::float8 AS vector_score
                FROM knowledge_chunks
                WHERE collection_uuid = $1 AND embedding IS NOT NULL
                ORDER BY embedding <=> $2 ASC
                LIMIT $3 * 3
            ),
            text_results AS (
                SELECT uuid, document_uuid, collection_uuid, ordinal, content, metadata, created_at,
                       ROW_NUMBER() OVER (ORDER BY ts_rank(to_tsvector('english', content), plainto_tsquery('english', $4)) DESC) AS text_rank
                FROM knowledge_chunks
                WHERE collection_uuid = $1
                  AND to_tsvector('english', content) @@ plainto_tsquery('english', $4)
                LIMIT $3 * 3
            ),
            combined AS (
                SELECT
                    COALESCE(v.uuid, t.uuid) AS uuid,
                    COALESCE(v.document_uuid, t.document_uuid) AS document_uuid,
                    COALESCE(v.collection_uuid, t.collection_uuid) AS collection_uuid,
                    COALESCE(v.ordinal, t.ordinal) AS ordinal,
                    COALESCE(v.content, t.content) AS content,
                    COALESCE(v.metadata, t.metadata) AS metadata,
                    COALESCE(v.created_at, t.created_at) AS created_at,
                    ((COALESCE(1.0 / (60 + v.vector_rank), 0) + COALESCE(1.0 / (60 + t.text_rank), 0)))::float8 AS score
                FROM vector_results v
                FULL OUTER JOIN text_results t ON v.uuid = t.uuid
            )
            SELECT uuid, document_uuid, collection_uuid, ordinal, content, metadata, created_at, score
            FROM combined
            WHERE score >= $5
            ORDER BY score DESC
            LIMIT $3
            "#,
        )
        .bind::<diesel::sql_types::Uuid, _>(collection_uuid)
        .bind::<pgvector::sql_types::Vector, _>(query_vec)
        .bind::<diesel::sql_types::BigInt, _>(limit)
        .bind::<diesel::sql_types::Text, _>(query)
        .bind::<diesel::sql_types::Float8, _>(threshold)
        .load::<ScoredChunkRow>(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(scored_row_to_entity).collect())
    }

    async fn delete_by_document(&self, document_uuid: Uuid) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        diesel::delete(
            knowledge_chunks::table.filter(knowledge_chunks::document_uuid.eq(document_uuid)),
        )
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;
        Ok(())
    }

    async fn delete_by_collection(&self, collection_uuid: Uuid) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        diesel::delete(
            knowledge_chunks::table.filter(knowledge_chunks::collection_uuid.eq(collection_uuid)),
        )
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;
        Ok(())
    }
}
