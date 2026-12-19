use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_credential_repository::PluginCredentialRepository;

#[derive(Debug, Clone)]
pub struct DeletePluginCredentialCommand {
    pub user_uuid: uuid::Uuid,
    pub plugin_slug: String,
    pub credential_name: String,
}

impl Command for DeletePluginCredentialCommand {}

pub struct DeletePluginCredentialCommandHandler<C>
where
    C: PluginCredentialRepository,
{
    creds: Arc<C>,
}

impl<C> DeletePluginCredentialCommandHandler<C>
where
    C: PluginCredentialRepository,
{
    pub fn new(creds: Arc<C>) -> Self {
        Self { creds }
    }
}

#[async_trait]
impl<C> CommandHandler<DeletePluginCredentialCommand> for DeletePluginCredentialCommandHandler<C>
where
    C: PluginCredentialRepository,
{
    type Output = ();

    async fn handle(&self, command: DeletePluginCredentialCommand) -> Result<(), AppError> {
        let name = command.credential_name.trim().to_string();
        self.creds
            .soft_delete(command.user_uuid, &command.plugin_slug, &name)
            .await
    }
}
