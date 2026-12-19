use std::pin::Pin;

use async_trait::async_trait;
use futures::stream::StreamExt;
use futures::Stream;
use reqwest::Client;
use serde::{Deserialize, Serialize};

use crate::application::ports::services::llm_service::{ChatMessage, LlmOptions, LlmService};

#[derive(Debug, Serialize)]
struct OpenAiChatRequest {
    model: String,
    messages: Vec<OpenAiMessage>,
    stream: bool,
    #[serde(flatten)]
    options: serde_json::Map<String, serde_json::Value>,
}

#[derive(Debug, Serialize)]
struct OpenAiMessage {
    role: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct OpenAiStreamChunk {
    choices: Vec<OpenAiStreamChoice>,
}

#[derive(Debug, Deserialize)]
struct OpenAiStreamChoice {
    delta: OpenAiDelta,
}

#[derive(Debug, Deserialize)]
struct OpenAiDelta {
    content: Option<String>,
}

pub struct OpenAiLlmService {
    client: Client,
    api_key: String,
}

impl OpenAiLlmService {
    pub fn new(api_key: String) -> Self {
        Self {
            client: Client::new(),
            api_key,
        }
    }
}

#[async_trait]
impl LlmService for OpenAiLlmService {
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
        if let Some(value) = options.temperature {
            settings.insert("temperature".into(), serde_json::json!(value));
        }
        if let Some(value) = options.max_tokens {
            settings.insert("max_tokens".into(), serde_json::json!(value));
        }
        if let Some(value) = options.top_p {
            settings.insert("top_p".into(), serde_json::json!(value));
        }
        if let Some(value) = options.frequency_penalty {
            settings.insert("frequency_penalty".into(), serde_json::json!(value));
        }
        if let Some(value) = options.presence_penalty {
            settings.insert("presence_penalty".into(), serde_json::json!(value));
        }
        if let Some(value) = options.stop {
            settings.insert("stop".into(), serde_json::json!(value));
        }
        if let Some(format) = options.response_format {
            settings.insert("response_format".into(), serde_json::json!({"type":format}));
        }
        let request = OpenAiChatRequest {
            model: model.to_string(),
            messages: messages
                .into_iter()
                .map(|m| OpenAiMessage {
                    role: m.role,
                    content: m.content,
                })
                .collect(),
            stream: true,
            options: settings,
        };

        let resp = self
            .client
            .post("https://api.openai.com/v1/chat/completions")
            .bearer_auth(&self.api_key)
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
                            if line == "data: [DONE]" || line.is_empty() {
                                continue;
                            }
                            if let Some(json_str) = line.strip_prefix("data: ") {
                                if let Ok(chunk) =
                                    serde_json::from_str::<OpenAiStreamChunk>(json_str)
                                {
                                    for choice in chunk.choices {
                                        if let Some(content) = choice.delta.content {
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
