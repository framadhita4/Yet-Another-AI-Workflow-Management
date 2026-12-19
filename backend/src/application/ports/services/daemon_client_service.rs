use async_trait::async_trait;
use uuid::Uuid;

use crate::domain::entities::plugin_instance::InstanceStatus;

#[async_trait]
pub trait DaemonClientService: Send + Sync {
    async fn install_plugin_from_github(
        &self,
        plugin_uuid: Uuid,
        repo: &str,
        git_ref: &str,
        path: Option<&str>,
    ) -> Result<(), anyhow::Error>;

    /// Start plugin with env vars (e.g. YAWM_PLUGIN_TOKEN) for the subprocess.
    async fn start_plugin(
        &self,
        plugin_uuid: Uuid,
        env: std::collections::HashMap<String, String>,
    ) -> Result<(), anyhow::Error>;

    async fn stop_plugin(&self, plugin_uuid: Uuid) -> Result<(), anyhow::Error>;

    async fn execute_tool(
        &self,
        plugin_uuid: Uuid,
        tool_name: &str,
        inputs: serde_json::Value,
    ) -> Result<serde_json::Value, anyhow::Error>;

    async fn get_status(&self, plugin_uuid: Uuid) -> Result<InstanceStatus, anyhow::Error>;

    async fn uninstall_plugin(&self, plugin_uuid: Uuid) -> Result<(), anyhow::Error>;

    /// Post inbound webhook body to a running tool plugin.
    async fn forward_webhook(
        &self,
        plugin_uuid: Uuid,
        payload: serde_json::Value,
    ) -> Result<serde_json::Value, anyhow::Error>;
}
