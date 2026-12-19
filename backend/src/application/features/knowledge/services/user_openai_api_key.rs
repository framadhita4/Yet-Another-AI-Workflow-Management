use std::sync::Arc;
use uuid::Uuid;

use super::plugin_credential::user_plugin_credential;
use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_credential_repository::PluginCredentialRepository;
use crate::application::ports::services::encryption_service::EncryptionService;

pub const YAWM_OPENAI_PLUGIN_SLUG: &str = "yawm:openai";

/// Decrypted OpenAI API key from the user's `yawm:openai` plugin credentials, if installed and set.
pub async fn user_openai_api_key<C, E>(
    plugin_credentials: &Arc<C>,
    encryption: &Arc<E>,
    user_uuid: Uuid,
) -> Result<Option<String>, AppError>
where
    C: PluginCredentialRepository + ?Sized,
    E: EncryptionService + ?Sized,
{
    user_plugin_credential(
        plugin_credentials,
        encryption,
        user_uuid,
        YAWM_OPENAI_PLUGIN_SLUG,
        "api_key",
    )
    .await
}
