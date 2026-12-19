use async_trait::async_trait;
use serde_json::Value;
use std::time::Duration;

use crate::application::errors::app_error::AppError;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ScriptLanguage {
    Python3,
    JavaScript,
    TypeScript,
}

impl ScriptLanguage {
    pub fn from_str_loose(s: &str) -> Self {
        match s.trim().to_lowercase().as_str() {
            "python" | "python3" | "py" => ScriptLanguage::Python3,
            "typescript" | "ts" => ScriptLanguage::TypeScript,
            _ => ScriptLanguage::JavaScript,
        }
    }
}

#[derive(Debug, Clone)]
pub struct SandboxExecutionResult {
    pub outputs: Value,
    pub stdout: String,
    pub stderr: String,
}

#[async_trait]
pub trait SandboxService: Send + Sync {
    async fn execute(
        &self,
        language: ScriptLanguage,
        code: &str,
        inputs: &Value,
        timeout: Duration,
    ) -> Result<SandboxExecutionResult, AppError>;
}
