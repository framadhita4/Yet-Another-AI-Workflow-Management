use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::plugin_credential_dto::{
    mask_secret, PluginCredentialDto,
};
use crate::application::ports::repositories::plugin_credential_repository::PluginCredentialRepository;
use crate::application::ports::services::encryption_service::EncryptionService;

#[derive(Debug, Clone)]
pub struct ListPluginCredentialsQuery {
    pub user_uuid: Uuid,
    pub plugin_slug: String,
}

impl Query for ListPluginCredentialsQuery {}

pub struct ListPluginCredentialsQueryHandler<C, E>
where
    C: PluginCredentialRepository,
    E: EncryptionService + ?Sized,
{
    creds: Arc<C>,
    encryption: Arc<E>,
}

impl<C, E> ListPluginCredentialsQueryHandler<C, E>
where
    C: PluginCredentialRepository,
    E: EncryptionService + ?Sized,
{
    pub fn new(creds: Arc<C>, encryption: Arc<E>) -> Self {
        Self { creds, encryption }
    }
}

#[async_trait]
impl<C, E> QueryHandler<ListPluginCredentialsQuery> for ListPluginCredentialsQueryHandler<C, E>
where
    C: PluginCredentialRepository,
    E: EncryptionService + ?Sized,
{
    type Output = Vec<PluginCredentialDto>;

    async fn handle(
        &self,
        query: ListPluginCredentialsQuery,
    ) -> Result<Vec<PluginCredentialDto>, AppError> {
        let rows = self
            .creds
            .list_by_user_and_plugin(query.user_uuid, &query.plugin_slug)
            .await?;

        let mut result = Vec::with_capacity(rows.len());
        for cred in rows {
            let plaintext = self
                .encryption
                .decrypt(&cred.encrypted_value)
                .await
                .unwrap_or_default();
            let masked = mask_secret(&plaintext);
            result.push(PluginCredentialDto::new(
                cred.uuid,
                query.plugin_slug.to_string(),
                cred.credential_name,
                masked,
                cred.created_at,
                cred.updated_at,
            ));
        }
        Ok(result)
    }
}
