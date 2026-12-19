use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::knowledge::chunking::preprocessing::preprocess_text;
use crate::application::features::knowledge::chunking::strategies::{
    general::chunk_general, parent_child::chunk_parent_child, recursive::chunk_recursive,
};
use crate::application::features::knowledge::chunking::text_utils::decode_separator_escapes;
use crate::application::features::knowledge::source::extract_text::extract_text_from_temp_file;
use crate::application::ports::repositories::knowledge_chunk_repository::KnowledgeChunkRepository;
use crate::application::ports::repositories::knowledge_collection_repository::KnowledgeCollectionRepository;
use crate::application::ports::repositories::knowledge_document_repository::KnowledgeDocumentRepository;
use crate::application::ports::services::embedding_service::EmbeddingService;
use crate::application::ports::services::temp_file_store::TempFileStore;
use crate::domain::entities::knowledge_chunk::KnowledgeChunk;

pub struct IngestDocumentCommand {
    pub document_uuid: Uuid,
    pub collection_uuid: Uuid,
    pub temp_file_uuid: Uuid,
    pub created_by: String,
}

impl Command for IngestDocumentCommand {}

pub struct IngestDocumentCommandHandler {
    collections: Arc<dyn KnowledgeCollectionRepository>,
    documents: Arc<dyn KnowledgeDocumentRepository>,
    chunks: Arc<dyn KnowledgeChunkRepository>,
    temp_file_store: Arc<dyn TempFileStore>,
    embedding_service: Arc<dyn EmbeddingService>,
}

impl IngestDocumentCommandHandler {
    pub fn new(
        collections: Arc<dyn KnowledgeCollectionRepository>,
        documents: Arc<dyn KnowledgeDocumentRepository>,
        chunks: Arc<dyn KnowledgeChunkRepository>,
        temp_file_store: Arc<dyn TempFileStore>,
        embedding_service: Arc<dyn EmbeddingService>,
    ) -> Self {
        Self {
            collections,
            documents,
            chunks,
            temp_file_store,
            embedding_service,
        }
    }
}

#[derive(Debug, serde::Deserialize)]
struct RagConfigJson {
    chunking: Option<ChunkingConfig>,
}

#[derive(Debug, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
struct ChunkingConfig {
    mode: Option<String>,
    delimiter: Option<String>,
    separators: Option<Vec<String>>,
    max_chunk_length: Option<usize>,
    chunk_overlap: Option<usize>,
    parent_chunk_size: Option<usize>,
    parent_chunk_overlap: Option<usize>,
    child_chunk_size: Option<usize>,
    child_chunk_overlap: Option<usize>,
    replace_consecutive_spaces: Option<bool>,
    remove_urls_and_emails: Option<bool>,
    preserve_structure: Option<bool>,
}

const EMBEDDING_BATCH_SIZE: usize = 64;

#[async_trait]
impl CommandHandler<IngestDocumentCommand> for IngestDocumentCommandHandler {
    type Output = ();

    async fn handle(&self, command: IngestDocumentCommand) -> Result<Self::Output, AppError> {
        let collection = self
            .collections
            .get_by_uuid(command.collection_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let file = self.temp_file_store.read(command.temp_file_uuid).await?;
        let text = extract_text_from_temp_file(file)?;

        let rag: RagConfigJson = serde_json::from_str(&collection.rag_config)
            .unwrap_or(RagConfigJson { chunking: None });
        let chunking = rag.chunking.unwrap_or(ChunkingConfig {
            mode: Some("general".into()),
            delimiter: Some("\n".into()),
            separators: Some(vec![]),
            max_chunk_length: Some(512),
            chunk_overlap: Some(50),
            parent_chunk_size: Some(1024),
            parent_chunk_overlap: Some(100),
            child_chunk_size: Some(256),
            child_chunk_overlap: Some(25),
            replace_consecutive_spaces: Some(true),
            remove_urls_and_emails: Some(false),
            preserve_structure: Some(false),
        });

        let mode = chunking.mode.as_deref().unwrap_or("general");
        let max_chunk_length = chunking.max_chunk_length.unwrap_or(512);
        let chunk_overlap = chunking.chunk_overlap.unwrap_or(50);
        let delimiter = chunking.delimiter.clone().unwrap_or_else(|| "\n".into());
        let separators: Vec<String> = chunking
            .separators
            .as_deref()
            .unwrap_or(&[])
            .iter()
            .map(|s| decode_separator_escapes(s))
            .collect();
        let processed_text = preprocess_text(
            &text,
            chunking.replace_consecutive_spaces.unwrap_or(true),
            chunking.remove_urls_and_emails.unwrap_or(false),
            chunking.preserve_structure.unwrap_or(false),
        );
        let processed_text = processed_text.trim();

        let chunk_entries: Vec<(String, Option<String>)> = match mode {
            "parent_child" => {
                let parent_size = chunking.parent_chunk_size.unwrap_or(1024);
                let parent_overlap = chunking.parent_chunk_overlap.unwrap_or(100);
                let child_size = chunking.child_chunk_size.unwrap_or(256);
                let child_overlap = chunking.child_chunk_overlap.unwrap_or(25);
                let groups = chunk_parent_child(
                    processed_text,
                    parent_size,
                    parent_overlap,
                    child_size,
                    child_overlap,
                    &separators,
                );
                groups
                    .into_iter()
                    .flat_map(|group| {
                        let parent = group.parent;
                        group
                            .children
                            .into_iter()
                            .map(move |child| (child, Some(parent.clone())))
                    })
                    .filter(|(content, _)| !content.trim().is_empty())
                    .collect()
            }
            "recursive" => {
                chunk_recursive(processed_text, max_chunk_length, chunk_overlap, &separators)
                    .into_iter()
                    .filter(|content| !content.trim().is_empty())
                    .map(|content| (content, None))
                    .collect()
            }
            _ => chunk_general(processed_text, max_chunk_length, chunk_overlap, &delimiter)
                .into_iter()
                .filter(|content| !content.trim().is_empty())
                .map(|content| (content, None))
                .collect(),
        };

        if chunk_entries.is_empty() {
            self.documents
                .update_status(command.document_uuid, "ready", 0, None)
                .await?;
            return Ok(());
        }

        let mut all_embeddings: Vec<Vec<f32>> = Vec::with_capacity(chunk_entries.len());
        for batch in chunk_entries.chunks(EMBEDDING_BATCH_SIZE) {
            let batch_texts: Vec<String> =
                batch.iter().map(|(content, _)| content.clone()).collect();
            let embeddings = self
                .embedding_service
                .embed(&batch_texts)
                .await
                .map_err(|e| AppError::Infra(anyhow::anyhow!("embedding failed: {e}")))?;
            all_embeddings.extend(embeddings);
        }

        if all_embeddings.len() != chunk_entries.len() {
            return Err(AppError::Infra(anyhow::anyhow!(
                "embedding provider returned {} vectors for {} chunks",
                all_embeddings.len(),
                chunk_entries.len()
            )));
        }
        if let Some(expected_dimensions) = all_embeddings.first().map(Vec::len) {
            if all_embeddings
                .iter()
                .any(|embedding| embedding.len() != expected_dimensions)
            {
                return Err(AppError::Infra(anyhow::anyhow!(
                    "embedding provider returned inconsistent vector dimensions"
                )));
            }
        }

        let document = self
            .documents
            .get_by_uuid(command.document_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        let mut entities: Vec<KnowledgeChunk> = Vec::with_capacity(chunk_entries.len());
        for (i, ((content, parent_content), embedding)) in chunk_entries
            .into_iter()
            .zip(all_embeddings.into_iter())
            .enumerate()
        {
            let mut metadata = serde_json::json!({
                "documentName": document.file_name,
            });
            if let Some(parent_content) = parent_content {
                metadata["parentContent"] = serde_json::Value::String(parent_content);
            }

            let chunk = KnowledgeChunk::new(
                command.document_uuid,
                command.collection_uuid,
                i as i32,
                content,
                Some(metadata.to_string()),
            )
            .map_err(AppError::Domain)?
            .with_embedding(embedding);

            entities.push(chunk);
        }

        let chunk_count = entities.len() as i32;
        self.chunks.insert_batch(&entities).await?;

        self.documents
            .update_status(command.document_uuid, "ready", chunk_count, None)
            .await?;

        Ok(())
    }
}
