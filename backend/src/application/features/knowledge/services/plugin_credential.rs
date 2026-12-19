use std::sync::Arc;

use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_credential_repository::PluginCredentialRepository;
use crate::application::ports::services::encryption_service::EncryptionService;

pub async fn user_plugin_credential<C, E>(
    plugin_credentials: &Arc<C>,
    encryption: &Arc<E>,
    user_uuid: Uuid,
    plugin_slug: &str,
    credential_name: &str,
) -> Result<Option<String>, AppError>
where
    C: PluginCredentialRepository + ?Sized,
    E: EncryptionService + ?Sized,
{
    let credentials = plugin_credentials
        .list_by_user_and_plugin(user_uuid, plugin_slug)
        .await?;

    let Some(ciphertext) = credentials
        .into_iter()
        .find(|credential| credential.credential_name == credential_name)
        .map(|credential| credential.encrypted_value)
    else {
        return Ok(None);
    };

    let value = encryption
        .decrypt(&ciphertext)
        .await
        .map_err(AppError::Infra)?;
    let value = value.trim().to_string();
    Ok((!value.is_empty()).then_some(value))
}
