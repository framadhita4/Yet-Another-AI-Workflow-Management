use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::application::ports::services::daemon_client_service::DaemonClientService;
use crate::application::ports::services::plugin_runtime_token_service::PluginRuntimeTokenService;

#[derive(Debug, Clone)]
pub struct EnablePluginCommand {
    pub plugin_slug: String,
    pub user_uuid: uuid::Uuid,
    pub user_email: String,
}

impl Command for EnablePluginCommand {}

pub struct EnablePluginCommandHandler<R>
where
    R: PluginRepository,
{
    plugins: Arc<R>,
    daemon: Arc<dyn DaemonClientService>,
    plugin_tokens: Arc<dyn PluginRuntimeTokenService>,
    public_api_url: String,
}

impl<R> EnablePluginCommandHandler<R>
where
    R: PluginRepository,
{
    pub fn new(
        plugins: Arc<R>,
        daemon: Arc<dyn DaemonClientService>,
        plugin_tokens: Arc<dyn PluginRuntimeTokenService>,
        public_api_url: String,
    ) -> Self {
        Self {
            plugins,
            daemon,
            plugin_tokens,
            public_api_url,
        }
    }
}

#[async_trait]
impl<R> CommandHandler<EnablePluginCommand> for EnablePluginCommandHandler<R>
where
    R: PluginRepository,
{
    type Output = ();

    async fn handle(&self, command: EnablePluginCommand) -> Result<(), AppError> {
        let plugin = self
            .plugins
            .get_by_slug(&command.plugin_slug)
            .await?
            .ok_or(AppError::NotFound)?;

        if plugin.install_status == crate::domain::entities::plugin::InstallStatus::Incompatible {
            return Err(AppError::Validation(
                "plugin is incompatible with the current system version".into(),
            ));
        }

        if plugin.is_enabled {
            return Ok(());
        }

        self.plugins.set_enabled(plugin.uuid, true).await?;

        let tok = self
            .plugin_tokens
            .issue(command.user_uuid, &command.user_email, &command.plugin_slug)
            .await?;

        let mut env = std::collections::HashMap::new();
        env.insert("YAWM_API_URL".into(), self.public_api_url.clone());
        env.insert("YAWM_PLUGIN_TOKEN".into(), tok);
        env.insert("YAWM_PLUGIN_UUID".into(), plugin.uuid.to_string());

        if let Err(e) = self.daemon.start_plugin(plugin.uuid, env).await {
            tracing::warn!(plugin_slug = ?command.plugin_slug, error = ?e, "daemon start failed on enable");
        }

        Ok(())
    }
}
