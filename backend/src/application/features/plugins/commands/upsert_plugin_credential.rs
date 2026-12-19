use std::sync::Arc;

use async_trait::async_trait;
use validator::Validate;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_credential_repository::PluginCredentialRepository;
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::application::ports::services::encryption_service::EncryptionService;

#[derive(Debug, Clone, Validate)]
pub struct UpsertPluginCredentialCommand {
    pub user_uuid: uuid::Uuid,
    pub plugin_slug: String,

    #[validate(length(min = 1, max = 128))]
    pub credential_name: String,

    #[validate(length(min = 1))]
    pub value: String,
}

impl Command for UpsertPluginCredentialCommand {}

pub struct UpsertPluginCredentialCommandHandler<R, C, E>
where
    R: PluginRepository,
    C: PluginCredentialRepository,
    E: EncryptionService + ?Sized,
{
    plugins: Arc<R>,
    creds: Arc<C>,
    encryption: Arc<E>,
}

impl<R, C, E> UpsertPluginCredentialCommandHandler<R, C, E>
where
    R: PluginRepository,
    C: PluginCredentialRepository,
    E: EncryptionService + ?Sized,
{
    pub fn new(plugins: Arc<R>, creds: Arc<C>, encryption: Arc<E>) -> Self {
        Self {
            plugins,
            creds,
            encryption,
        }
    }
}

#[async_trait]
impl<R, C, E> CommandHandler<UpsertPluginCredentialCommand>
    for UpsertPluginCredentialCommandHandler<R, C, E>
where
    R: PluginRepository,
    C: PluginCredentialRepository,
    E: EncryptionService + ?Sized,
{
    type Output = ();

    async fn handle(&self, command: UpsertPluginCredentialCommand) -> Result<(), AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        self.plugins
            .get_by_slug(&command.plugin_slug)
            .await?
            .ok_or(AppError::NotFound)?;

        let encrypted = self.encryption.encrypt(command.value.trim()).await?;
        let name = command.credential_name.trim().to_string();

        self.creds
            .upsert(command.user_uuid, &command.plugin_slug, &name, &encrypted)
            .await?;

        Ok(())
    }
}
