use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::application::ports::services::daemon_client_service::DaemonClientService;

#[derive(Debug, Clone)]
pub struct DisablePluginCommand {
    pub plugin_slug: String,
}

impl Command for DisablePluginCommand {}

pub struct DisablePluginCommandHandler<R>
where
    R: PluginRepository,
{
    plugins: Arc<R>,
    daemon: Arc<dyn DaemonClientService>,
}

impl<R> DisablePluginCommandHandler<R>
where
    R: PluginRepository,
{
    pub fn new(plugins: Arc<R>, daemon: Arc<dyn DaemonClientService>) -> Self {
        Self { plugins, daemon }
    }
}

#[async_trait]
impl<R> CommandHandler<DisablePluginCommand> for DisablePluginCommandHandler<R>
where
    R: PluginRepository,
{
    type Output = ();

    async fn handle(&self, command: DisablePluginCommand) -> Result<(), AppError> {
        let plugin = self
            .plugins
            .get_by_slug(&command.plugin_slug)
            .await?
            .ok_or(AppError::NotFound)?;

        if !plugin.is_enabled {
            return Ok(());
        }

        self.plugins.set_enabled(plugin.uuid, false).await?;

        if let Err(e) = self.daemon.stop_plugin(plugin.uuid).await {
            tracing::warn!(plugin_slug = ?command.plugin_slug, error = ?e, "daemon stop failed on disable");
        }

        Ok(())
    }
}
