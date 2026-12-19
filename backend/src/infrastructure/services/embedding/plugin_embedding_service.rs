use async_trait::async_trait;
use reqwest::Client;
use serde::{Deserialize, Serialize};

use crate::application::ports::services::embedding_service::EmbeddingService;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EmbeddingProtocol {
    OpenAi,
    Voyage,
    Cohere,
    GoogleGemini,
}

impl TryFrom<&str> for EmbeddingProtocol {
    type Error = anyhow::Error;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value.trim().to_lowercase().as_str() {
            "openai" | "openai-compatible" => Ok(Self::OpenAi),
            "voyage" => Ok(Self::Voyage),
            "cohere" => Ok(Self::Cohere),
            "google-gemini" | "gemini" => Ok(Self::GoogleGemini),
            other => Err(anyhow::anyhow!("unsupported embedding protocol: {other}")),
        }
    }
}

pub struct PluginEmbeddingService {
    client: Client,
    protocol: EmbeddingProtocol,
    endpoint: String,
    api_key: String,
    model: String,
    dimensions: Option<usize>,
    normalize: bool,
}

impl PluginEmbeddingService {
    pub fn new(
        protocol: EmbeddingProtocol,
        endpoint: String,
        api_key: String,
        model: String,
        dimensions: Option<usize>,
        normalize: bool,
    ) -> Self {
        Self {
            client: Client::new(),
            protocol,
            endpoint: endpoint.trim_end_matches('/').to_string(),
            api_key,
            model,
            dimensions,
            normalize,
        }
    }

    async fn embed_openai(&self, texts: &[String]) -> Result<Vec<Vec<f32>>, anyhow::Error> {
        let response = self
            .client
            .post(&self.endpoint)
            .bearer_auth(&self.api_key)
            .json(&OpenAiRequest {
                model: &self.model,
                input: texts,
                dimensions: self.dimensions,
            })
            .send()
            .await?
            .error_for_status()?
            .json::<OpenAiResponse>()
            .await?;
        Ok(response
            .data
            .into_iter()
            .map(|item| item.embedding)
            .collect())
    }

    async fn embed_cohere(
        &self,
        texts: &[String],
        input_type: &str,
    ) -> Result<Vec<Vec<f32>>, anyhow::Error> {
        let response = self
            .client
            .post(&self.endpoint)
            .bearer_auth(&self.api_key)
            .json(&CohereRequest {
                model: &self.model,
                texts,
                input_type,
                embedding_types: ["float"],
                output_dimension: self.dimensions,
            })
            .send()
            .await?
            .error_for_status()?
            .json::<CohereResponse>()
            .await?;
        Ok(response.embeddings.float)
    }

    async fn embed_voyage(
        &self,
        texts: &[String],
        input_type: &str,
    ) -> Result<Vec<Vec<f32>>, anyhow::Error> {
        let response = self
            .client
            .post(&self.endpoint)
            .bearer_auth(&self.api_key)
            .json(&VoyageRequest {
                model: &self.model,
                input: texts,
                input_type,
                output_dimension: self.dimensions,
            })
            .send()
            .await?
            .error_for_status()?
            .json::<OpenAiResponse>()
            .await?;
        Ok(response
            .data
            .into_iter()
            .map(|item| item.embedding)
            .collect())
    }

    async fn embed_gemini(
        &self,
        texts: &[String],
        task_type: &str,
    ) -> Result<Vec<Vec<f32>>, anyhow::Error> {
        let model_path = format!("models/{}", self.model);
        let requests = texts
            .iter()
            .map(|text| GeminiEmbedRequest {
                model: &model_path,
                content: GeminiContent {
                    parts: vec![GeminiPart { text }],
                },
                task_type,
                output_dimensionality: self.dimensions,
            })
            .collect();
        let url = format!("{}/models/{}:batchEmbedContents", self.endpoint, self.model);
        let response = self
            .client
            .post(url)
            .header("x-goog-api-key", &self.api_key)
            .json(&GeminiBatchRequest { requests })
            .send()
            .await?
            .error_for_status()?
            .json::<GeminiBatchResponse>()
            .await?;
        Ok(response
            .embeddings
            .into_iter()
            .map(|embedding| embedding.values)
            .collect())
    }
}

#[async_trait]
impl EmbeddingService for PluginEmbeddingService {
    async fn embed(&self, texts: &[String]) -> Result<Vec<Vec<f32>>, anyhow::Error> {
        if texts.is_empty() {
            return Ok(Vec::new());
        }
        self.embed_for_purpose(texts, false).await
    }

    async fn embed_query(&self, texts: &[String]) -> Result<Vec<Vec<f32>>, anyhow::Error> {
        self.embed_for_purpose(texts, true).await
    }

    fn dimensions(&self) -> usize {
        self.dimensions.unwrap_or(0)
    }
}

impl PluginEmbeddingService {
    async fn embed_for_purpose(
        &self,
        texts: &[String],
        is_query: bool,
    ) -> Result<Vec<Vec<f32>>, anyhow::Error> {
        if texts.is_empty() {
            return Ok(Vec::new());
        }
        let mut embeddings = match self.protocol {
            EmbeddingProtocol::OpenAi => self.embed_openai(texts).await,
            EmbeddingProtocol::Voyage => {
                self.embed_voyage(texts, if is_query { "query" } else { "document" })
                    .await
            }
            EmbeddingProtocol::Cohere => {
                self.embed_cohere(
                    texts,
                    if is_query {
                        "search_query"
                    } else {
                        "search_document"
                    },
                )
                .await
            }
            EmbeddingProtocol::GoogleGemini => {
                self.embed_gemini(
                    texts,
                    if is_query {
                        "RETRIEVAL_QUERY"
                    } else {
                        "RETRIEVAL_DOCUMENT"
                    },
                )
                .await
            }
        }?;
        if self.normalize {
            embeddings
                .iter_mut()
                .for_each(|embedding| normalize(embedding));
        }
        Ok(embeddings)
    }
}

fn normalize(embedding: &mut [f32]) {
    let norm = embedding
        .iter()
        .map(|value| value * value)
        .sum::<f32>()
        .sqrt();
    if norm > f32::EPSILON {
        embedding.iter_mut().for_each(|value| *value /= norm);
    }
}

#[cfg(test)]
mod tests {
    use super::normalize;

    #[test]
    fn normalizes_vector_to_unit_length() {
        let mut vector = vec![3.0, 4.0];
        normalize(&mut vector);
        assert!((vector[0] - 0.6).abs() < 0.0001);
        assert!((vector[1] - 0.8).abs() < 0.0001);
    }
}

#[derive(Serialize)]
struct OpenAiRequest<'a> {
    model: &'a str,
    input: &'a [String],
    #[serde(skip_serializing_if = "Option::is_none")]
    dimensions: Option<usize>,
}

#[derive(Deserialize)]
struct OpenAiResponse {
    data: Vec<OpenAiEmbedding>,
}

#[derive(Deserialize)]
struct OpenAiEmbedding {
    embedding: Vec<f32>,
}

#[derive(Serialize)]
struct CohereRequest<'a> {
    model: &'a str,
    texts: &'a [String],
    input_type: &'a str,
    embedding_types: [&'a str; 1],
    #[serde(skip_serializing_if = "Option::is_none")]
    output_dimension: Option<usize>,
}

#[derive(Serialize)]
struct VoyageRequest<'a> {
    model: &'a str,
    input: &'a [String],
    input_type: &'a str,
    #[serde(skip_serializing_if = "Option::is_none")]
    output_dimension: Option<usize>,
}

#[derive(Deserialize)]
struct CohereResponse {
    embeddings: CohereEmbeddings,
}

#[derive(Deserialize)]
struct CohereEmbeddings {
    float: Vec<Vec<f32>>,
}

#[derive(Serialize)]
struct GeminiBatchRequest<'a> {
    requests: Vec<GeminiEmbedRequest<'a>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct GeminiEmbedRequest<'a> {
    model: &'a str,
    content: GeminiContent<'a>,
    task_type: &'a str,
    #[serde(skip_serializing_if = "Option::is_none")]
    output_dimensionality: Option<usize>,
}

#[derive(Serialize)]
struct GeminiContent<'a> {
    parts: Vec<GeminiPart<'a>>,
}

#[derive(Serialize)]
struct GeminiPart<'a> {
    text: &'a str,
}

#[derive(Deserialize)]
struct GeminiBatchResponse {
    embeddings: Vec<GeminiEmbedding>,
}

#[derive(Deserialize)]
struct GeminiEmbedding {
    values: Vec<f32>,
}
