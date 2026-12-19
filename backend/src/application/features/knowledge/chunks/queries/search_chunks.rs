use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::chunks::dto::chunk_dto::KnowledgeChunkDto;
use crate::application::ports::repositories::knowledge_chunk_repository::KnowledgeChunkRepository;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::application::ports::services::embedding_service::EmbeddingService;

pub struct SearchChunksQuery {
    pub collection_uuid: Uuid,
    pub query: String,
    pub top_k: i64,
}

impl Query for SearchChunksQuery {}

pub struct SearchChunksQueryHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
    chunks: Arc<dyn KnowledgeChunkRepository>,
    embedding_service: Arc<dyn EmbeddingService>,
}

impl SearchChunksQueryHandler {
    pub fn new(
        collections: Arc<dyn KnowledgeCollectionRepository>,
        chunks: Arc<dyn KnowledgeChunkRepository>,
        embedding_service: Arc<dyn EmbeddingService>,
    ) -> Self {
        Self {
            collections,
            chunks,
            embedding_service,
        }
    }
}

#[derive(Debug, serde::Deserialize)]
struct RagRetrievalConfig {
    retrieval: Option<RetrievalSection>,
}

#[derive(Debug, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
struct RetrievalSection {
    method: Option<String>,
    score_threshold_enabled: Option<bool>,
    score_threshold: Option<f64>,
}

#[async_trait]
impl QueryHandler<SearchChunksQuery> for SearchChunksQueryHandler {
    type Output = Vec<KnowledgeChunkDto>;

    async fn handle(&self, query: SearchChunksQuery) -> Result<Self::Output, AppError> {
        let collection = self
            .collections
            .get_by_uuid(query.collection_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let rag: RagRetrievalConfig = serde_json::from_str(&collection.rag_config)
            .unwrap_or(RagRetrievalConfig { retrieval: None });

        let retrieval = rag.retrieval.unwrap_or(RetrievalSection {
            method: Some("vector".into()),
            score_threshold_enabled: Some(false),
            score_threshold: Some(0.0),
        });

        let method = retrieval.method.as_deref().unwrap_or("vector");
        let score_threshold = if retrieval.score_threshold_enabled.unwrap_or(false) {
            retrieval.score_threshold
        } else {
            None
        };

        match method {
            "fulltext" => {
                let chunks = self
                    .chunks
                    .search_by_content(query.collection_uuid, &query.query, query.top_k)
                    .await?;
                Ok(chunks.into_iter().map(KnowledgeChunkDto::from).collect())
            }
            "hybrid" => {
                let query_embedding = self
                    .embedding_service
                    .embed_query(&[query.query.clone()])
                    .await
                    .map_err(|e| AppError::Infra(anyhow::anyhow!("embed query failed: {e}")))?
                    .into_iter()
                    .next()
                    .ok_or_else(|| {
                        AppError::Infra(anyhow::anyhow!("embedding returned empty result"))
                    })?;

                let scored = self
                    .chunks
                    .search_hybrid(
                        query.collection_uuid,
                        &query.query,
                        &query_embedding,
                        query.top_k,
                        score_threshold,
                    )
                    .await?;
                Ok(scored.into_iter().map(KnowledgeChunkDto::from).collect())
            }
            _ => {
                let query_embedding = self
                    .embedding_service
                    .embed_query(&[query.query.clone()])
                    .await
                    .map_err(|e| AppError::Infra(anyhow::anyhow!("embed query failed: {e}")))?
                    .into_iter()
                    .next()
                    .ok_or_else(|| {
                        AppError::Infra(anyhow::anyhow!("embedding returned empty result"))
                    })?;

                let scored = self
                    .chunks
                    .search_by_vector(
                        query.collection_uuid,
                        &query_embedding,
                        query.top_k,
                        score_threshold,
                    )
                    .await?;
                Ok(scored.into_iter().map(KnowledgeChunkDto::from).collect())
            }
        }
    }
}
