use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::application::ports::services::daemon_client_service::DaemonClientService;

#[derive(Debug, Clone)]
pub struct UninstallPluginCommand {
    pub plugin_uuid: uuid::Uuid,
    pub uninstalled_by: String,
}

impl Command for UninstallPluginCommand {}

pub struct UninstallPluginCommandHandler<R>
where
    R: PluginRepository,
{
    plugins: Arc<R>,
    daemon: Arc<dyn DaemonClientService>,
}

impl<R> UninstallPluginCommandHandler<R>
where
    R: PluginRepository,
{
    pub fn new(plugins: Arc<R>, daemon: Arc<dyn DaemonClientService>) -> Self {
        Self { plugins, daemon }
    }
}

#[async_trait]
impl<R> CommandHandler<UninstallPluginCommand> for UninstallPluginCommandHandler<R>
where
    R: PluginRepository,
{
    type Output = ();

    async fn handle(&self, command: UninstallPluginCommand) -> Result<(), AppError> {
        let plugin = self
            .plugins
            .get_by_uuid(command.plugin_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        if plugin.install_source == crate::domain::entities::plugin::InstallSource::Builtin {
            return Err(AppError::Validation(
                "built-in plugins cannot be uninstalled".into(),
            ));
        }

        if let Err(e) = self.daemon.stop_plugin(plugin.uuid).await {
            tracing::warn!(plugin_uuid = ?plugin.uuid, error = ?e, "daemon stop failed during uninstall");
        }
        if let Err(e) = self.daemon.uninstall_plugin(plugin.uuid).await {
            tracing::warn!(plugin_uuid = ?plugin.uuid, error = ?e, "daemon uninstall cleanup failed");
        }

        self.plugins.soft_delete(command.plugin_uuid).await
    }
}
