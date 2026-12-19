use serde::Deserialize;

#[derive(Debug, Deserialize)]
struct RagRetrievalConfig {
    retrieval: Option<RetrievalSection>,
    indexing: Option<IndexingSection>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RetrievalSection {
    method: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
struct IndexingSection {
    embedding_provider: Option<String>,
    embedding_model: Option<String>,
    embedding_dimensions: Option<usize>,
    normalize_embeddings: Option<bool>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EmbeddingSelection {
    pub plugin_slug: String,
    pub model: String,
    pub dimensions: Option<usize>,
    pub normalize: bool,
}

pub fn embedding_selection(
    rag_config_json: &str,
    default_provider: &str,
    default_model: &str,
    default_dimensions: usize,
) -> EmbeddingSelection {
    let rag: RagRetrievalConfig =
        serde_json::from_str(rag_config_json).unwrap_or(RagRetrievalConfig {
            retrieval: None,
            indexing: None,
        });
    let has_explicit_selection = rag.indexing.is_some();
    let indexing = rag.indexing.unwrap_or(IndexingSection {
        embedding_provider: None,
        embedding_model: None,
        embedding_dimensions: None,
        normalize_embeddings: None,
    });
    let provider = indexing
        .embedding_provider
        .as_deref()
        .unwrap_or(default_provider);
    let plugin_slug = if provider.starts_with("yawm:") {
        provider.to_string()
    } else {
        format!("yawm:{provider}")
    };

    EmbeddingSelection {
        plugin_slug,
        model: indexing
            .embedding_model
            .unwrap_or_else(|| default_model.to_string()),
        dimensions: indexing.embedding_dimensions.or_else(|| {
            (!has_explicit_selection && default_dimensions > 0).then_some(default_dimensions)
        }),
        normalize: indexing.normalize_embeddings.unwrap_or(true),
    }
}

/// Returns true when the collection's RAG retrieval config uses vector or hybrid search
/// (both require query embeddings). Default matches `search_chunks` handler (`vector`).
pub fn retrieval_requires_query_embedding(rag_config_json: &str) -> bool {
    let rag: RagRetrievalConfig =
        serde_json::from_str(rag_config_json).unwrap_or(RagRetrievalConfig {
            retrieval: None,
            indexing: None,
        });

    let retrieval = rag.retrieval.unwrap_or(RetrievalSection {
        method: Some("vector".into()),
    });

    let method = retrieval.method.as_deref().unwrap_or("vector");
    match method {
        "fulltext" => false,
        _ => true,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_plugin_embedding_selection() {
        let selection = embedding_selection(
            r#"{"indexing":{"embeddingProvider":"yawm:mistral","embeddingModel":"mistral-embed","embeddingDimensions":1024}}"#,
            "openai",
            "fallback",
            1536,
        );
        assert_eq!(selection.plugin_slug, "yawm:mistral");
        assert_eq!(selection.model, "mistral-embed");
        assert_eq!(selection.dimensions, Some(1024));
        assert!(selection.normalize);
    }

    #[test]
    fn normalizes_legacy_provider_name() {
        let selection = embedding_selection("{}", "openai", "default", 1536);
        assert_eq!(selection.plugin_slug, "yawm:openai");
    }
}
