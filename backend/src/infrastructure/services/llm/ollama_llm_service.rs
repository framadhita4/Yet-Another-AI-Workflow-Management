use std::pin::Pin;

use async_trait::async_trait;
use futures::stream::StreamExt;
use futures::Stream;
use reqwest::Client;
use serde::{Deserialize, Serialize};

use crate::application::ports::services::llm_service::{ChatMessage, LlmOptions, LlmService};

#[derive(Debug, Serialize)]
struct OllamaChatRequest {
    model: String,
    messages: Vec<OllamaMessage>,
    stream: bool,
    #[serde(flatten)]
    options: serde_json::Map<String, serde_json::Value>,
}

#[derive(Debug, Serialize)]
struct OllamaMessage {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct OllamaStreamChunk {
    message: Option<OllamaChunkMessage>,
}

#[derive(Debug, Deserialize)]
struct OllamaChunkMessage {
    content: Option<String>,
}

pub struct OllamaLlmService {
    client: Client,
    base_url: String,
}

impl OllamaLlmService {
    pub fn new(base_url: String) -> Self {
        Self {
            client: Client::new(),
            base_url,
        }
    }
}

#[async_trait]
impl LlmService for OllamaLlmService {
    async fn chat_stream(
        &self,
        model: &str,
        messages: Vec<ChatMessage>,
    ) -> Result<Pin<Box<dyn Stream<Item = Result<String, anyhow::Error>> + Send>>, anyhow::Error>
    {
        self.chat_stream_with_options(model, messages, LlmOptions::default())
            .await
    }

    async fn chat_stream_with_options(
        &self,
        model: &str,
        messages: Vec<ChatMessage>,
        options: LlmOptions,
    ) -> Result<Pin<Box<dyn Stream<Item = Result<String, anyhow::Error>> + Send>>, anyhow::Error>
    {
        let mut settings = serde_json::Map::new();
        let mut sampling = serde_json::Map::new();
        if let Some(value) = options.temperature {
            sampling.insert("temperature".into(), serde_json::json!(value));
        }
        if let Some(value) = options.max_tokens {
            sampling.insert("num_predict".into(), serde_json::json!(value));
        }
        if let Some(value) = options.top_p {
            sampling.insert("top_p".into(), serde_json::json!(value));
        }
        if let Some(value) = options.frequency_penalty {
            sampling.insert("frequency_penalty".into(), serde_json::json!(value));
        }
        if let Some(value) = options.presence_penalty {
            sampling.insert("presence_penalty".into(), serde_json::json!(value));
        }
        if let Some(value) = options.stop {
            sampling.insert("stop".into(), serde_json::json!(value));
        }
        settings.insert("options".into(), sampling.into());
        if options.response_format.as_deref() == Some("json_object") {
            settings.insert("format".into(), serde_json::json!("json"));
        }
        let request = OllamaChatRequest {
            model: model.to_string(),
            messages: messages
                .into_iter()
                .map(|m| OllamaMessage {
                    role: m.role,
                    content: m.content,
                })
                .collect(),
            stream: true,
            options: settings,
        };

        let resp = self
            .client
            .post(format!("{}/api/chat", self.base_url))
            .json(&request)
            .send()
            .await?
            .error_for_status()?;

        let byte_stream = resp.bytes_stream();

        let stream = byte_stream
            .map(|chunk_result| -> Vec<Result<String, anyhow::Error>> {
                match chunk_result {
                    Err(e) => vec![Err(anyhow::Error::from(e))],
                    Ok(bytes) => {
                        let text = String::from_utf8_lossy(&bytes);
                        let mut tokens = Vec::new();
                        for line in text.lines() {
                            let line = line.trim();
                            if line.is_empty() {
                                continue;
                            }
                            if let Ok(chunk) = serde_json::from_str::<OllamaStreamChunk>(line) {
                                if let Some(msg) = chunk.message {
                                    if let Some(content) = msg.content {
                                        if !content.is_empty() {
                                            tokens.push(Ok(content));
                                        }
                                    }
                                }
                            }
                        }
                        tokens
                    }
                }
            })
            .flat_map(futures::stream::iter);

        Ok(Box::pin(stream))
    }
}
