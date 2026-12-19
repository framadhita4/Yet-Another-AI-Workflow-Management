use std::pin::Pin;
use std::sync::Arc;

use async_trait::async_trait;
use futures::Stream;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::knowledge_chunk_repository::KnowledgeChunkRepository;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::application::ports::services::embedding_service::EmbeddingService;
use crate::application::ports::services::llm_service::{ChatMessage, LlmService};

pub struct QueryKnowledgeQuery {
    pub collection_uuid: Uuid,
    pub query: String,
    pub top_k: i64,
    pub model: String,
}

impl Query for QueryKnowledgeQuery {}

pub struct QueryKnowledgeQueryHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
    chunks: Arc<dyn KnowledgeChunkRepository>,
    embedding_service: Arc<dyn EmbeddingService>,
    llm_service: Arc<dyn LlmService>,
}

impl QueryKnowledgeQueryHandler {
    pub fn new(
        collections: Arc<dyn KnowledgeCollectionRepository>,
        chunks: Arc<dyn KnowledgeChunkRepository>,
        embedding_service: Arc<dyn EmbeddingService>,
        llm_service: Arc<dyn LlmService>,
    ) -> Self {
        Self {
            collections,
            chunks,
            embedding_service,
            llm_service,
        }
    }
}

#[async_trait]
impl QueryHandler<QueryKnowledgeQuery> for QueryKnowledgeQueryHandler {
    type Output = Pin<Box<dyn Stream<Item = Result<String, anyhow::Error>> + Send>>;

    async fn handle(&self, query: QueryKnowledgeQuery) -> Result<Self::Output, AppError> {
        self.collections
            .get_by_uuid(query.collection_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let query_embedding = self
            .embedding_service
            .embed_query(&[query.query.clone()])
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("embed query failed: {e}")))?
            .into_iter()
            .next()
            .ok_or_else(|| AppError::Infra(anyhow::anyhow!("embedding returned empty result")))?;

        let scored_chunks = self
            .chunks
            .search_by_vector(query.collection_uuid, &query_embedding, query.top_k, None)
            .await?;

        let mut context = String::new();
        for (i, sc) in scored_chunks.iter().enumerate() {
            let metadata: serde_json::Value =
                serde_json::from_str(&sc.chunk.metadata).unwrap_or(serde_json::Value::Null);
            let context_content = metadata
                .get("parentContent")
                .and_then(serde_json::Value::as_str)
                .unwrap_or(&sc.chunk.content);
            context.push_str(&format!(
                "[Source {}] (score: {:.3})\n{}\n\n",
                i + 1,
                sc.score,
                context_content
            ));
        }

        let system_prompt = format!(
            "You are a helpful assistant. Answer the user's question based on the provided context. \
             If the context does not contain enough information, say so. \
             Always cite which source(s) you used by referencing [Source N].\n\n\
             Context:\n{context}"
        );

        let messages = vec![
            ChatMessage {
                role: "system".to_string(),
                content: system_prompt,
            },
            ChatMessage {
                role: "user".to_string(),
                content: query.query,
            },
        ];

        let stream = self
            .llm_service
            .chat_stream(&query.model, messages)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("LLM stream failed: {e}")))?;

        Ok(stream)
    }
}
