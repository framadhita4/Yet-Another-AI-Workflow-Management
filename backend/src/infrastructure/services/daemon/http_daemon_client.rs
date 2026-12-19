use async_trait::async_trait;
use reqwest::Client;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::application::ports::services::daemon_client_service::DaemonClientService;
use crate::domain::entities::plugin_instance::InstanceStatus;

#[derive(Debug, Serialize)]
struct InstallRequest {
    plugin_uuid: Uuid,
    repo: String,
    git_ref: String,
    path: Option<String>,
}

#[derive(Debug, Serialize)]
struct StartRequest {
    env: std::collections::HashMap<String, String>,
}

#[derive(Debug, Serialize)]
struct ExecuteRequest {
    tool_name: String,
    inputs: serde_json::Value,
}

#[derive(Debug, Deserialize)]
struct StatusResponse {
    status: String,
}

#[derive(Debug, Deserialize)]
struct ExecuteResponse {
    result: serde_json::Value,
}

pub struct HttpDaemonClientService {
    base_url: String,
    client: Client,
}

impl HttpDaemonClientService {
    pub fn new(base_url: String) -> Self {
        Self {
            base_url,
            client: Client::new(),
        }
    }
}

#[async_trait]
impl DaemonClientService for HttpDaemonClientService {
    async fn install_plugin_from_github(
        &self,
        plugin_uuid: Uuid,
        repo: &str,
        git_ref: &str,
        path: Option<&str>,
    ) -> Result<(), anyhow::Error> {
        let url = format!("{}/plugins/install", self.base_url);
        self.client
            .post(&url)
            .json(&InstallRequest {
                plugin_uuid,
                repo: repo.to_string(),
                git_ref: git_ref.to_string(),
                path: path.map(str::to_string),
            })
            .send()
            .await?
            .error_for_status()?;
        Ok(())
    }

    async fn start_plugin(
        &self,
        plugin_uuid: Uuid,
        env: std::collections::HashMap<String, String>,
    ) -> Result<(), anyhow::Error> {
        let url = format!("{}/plugins/{}/start", self.base_url, plugin_uuid);
        self.client
            .post(&url)
            .json(&StartRequest { env })
            .send()
            .await?
            .error_for_status()?;
        Ok(())
    }

    async fn stop_plugin(&self, plugin_uuid: Uuid) -> Result<(), anyhow::Error> {
        let url = format!("{}/plugins/{}/stop", self.base_url, plugin_uuid);
        self.client.post(&url).send().await?.error_for_status()?;
        Ok(())
    }

    async fn execute_tool(
        &self,
        plugin_uuid: Uuid,
        tool_name: &str,
        inputs: serde_json::Value,
    ) -> Result<serde_json::Value, anyhow::Error> {
        let url = format!("{}/plugins/{}/execute", self.base_url, plugin_uuid);
        let resp: ExecuteResponse = self
            .client
            .post(&url)
            .json(&ExecuteRequest {
                tool_name: tool_name.to_string(),
                inputs,
            })
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        Ok(resp.result)
    }

    async fn get_status(&self, plugin_uuid: Uuid) -> Result<InstanceStatus, anyhow::Error> {
        let url = format!("{}/plugins/{}/status", self.base_url, plugin_uuid);
        let resp: StatusResponse = self
            .client
            .get(&url)
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        InstanceStatus::try_from(resp.status.as_str())
            .map_err(|e: crate::domain::errors::domain_error::DomainError| anyhow::anyhow!("{}", e))
    }

    async fn uninstall_plugin(&self, plugin_uuid: Uuid) -> Result<(), anyhow::Error> {
        let url = format!("{}/plugins/{}", self.base_url, plugin_uuid);
        self.client.delete(&url).send().await?.error_for_status()?;
        Ok(())
    }

    async fn forward_webhook(
        &self,
        plugin_uuid: Uuid,
        payload: serde_json::Value,
    ) -> Result<serde_json::Value, anyhow::Error> {
        let url = format!("{}/plugins/{}/webhook", self.base_url, plugin_uuid);
        let v: ExecuteResponse = self
            .client
            .post(&url)
            .json(&payload)
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        Ok(v.result)
    }
}

pub struct NoopDaemonClientService;

#[async_trait]
impl DaemonClientService for NoopDaemonClientService {
    async fn install_plugin_from_github(
        &self,
        _: Uuid,
        _: &str,
        _: &str,
        _: Option<&str>,
    ) -> Result<(), anyhow::Error> {
        Ok(())
    }
    async fn start_plugin(
        &self,
        _: Uuid,
        _: std::collections::HashMap<String, String>,
    ) -> Result<(), anyhow::Error> {
        Ok(())
    }
    async fn stop_plugin(&self, _: Uuid) -> Result<(), anyhow::Error> {
        Ok(())
    }
    async fn execute_tool(
        &self,
        _: Uuid,
        _: &str,
        _: serde_json::Value,
    ) -> Result<serde_json::Value, anyhow::Error> {
        Ok(serde_json::Value::Null)
    }
    async fn get_status(&self, _: Uuid) -> Result<InstanceStatus, anyhow::Error> {
        Ok(InstanceStatus::Stopped)
    }
    async fn uninstall_plugin(&self, _: Uuid) -> Result<(), anyhow::Error> {
        Ok(())
    }

    async fn forward_webhook(
        &self,
        _: Uuid,
        payload: serde_json::Value,
    ) -> Result<serde_json::Value, anyhow::Error> {
        Ok(serde_json::json!({ "ack": true, "echo": payload }))
    }
}
