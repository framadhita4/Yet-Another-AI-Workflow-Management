use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_credential_repository::PluginCredentialRepository;
use crate::domain::entities::plugin_credential::PluginCredential;
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::{plugin_credentials, plugins};

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = plugin_credentials)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct PluginCredentialRow {
    id: i64,
    uuid: Uuid,
    user_uuid: Uuid,
    plugin_uuid: Uuid,
    credential_name: String,
    encrypted_value: String,
    created_at: DateTime<Utc>,
    updated_at: Option<DateTime<Utc>>,
    deleted_at: Option<DateTime<Utc>>,
}

impl From<PluginCredentialRow> for PluginCredential {
    fn from(row: PluginCredentialRow) -> Self {
        Self {
            uuid: row.uuid,
            user_uuid: row.user_uuid,
            plugin_uuid: row.plugin_uuid,
            credential_name: row.credential_name,
            encrypted_value: row.encrypted_value,
            created_at: row.created_at,
            updated_at: row.updated_at,
            deleted_at: row.deleted_at,
        }
    }
}

#[derive(Insertable)]
#[diesel(table_name = plugin_credentials)]
struct NewPluginCredentialRow<'a> {
    user_uuid: Uuid,
    plugin_uuid: Uuid,
    credential_name: &'a str,
    encrypted_value: &'a str,
}

pub struct DieselPluginCredentialRepository {
    pool: Arc<DbPool>,
}

impl DieselPluginCredentialRepository {
    pub fn new(pool: Arc<DbPool>) -> Self {
        Self { pool }
    }

    async fn get_conn(
        &self,
    ) -> Result<
        diesel_async::pooled_connection::deadpool::Object<diesel_async::AsyncPgConnection>,
        AppError,
    > {
        self.pool.get().await.map_err(|e| {
            AppError::Infra(anyhow::anyhow!(
                "Failed to obtain database connection from pool: {e}"
            ))
        })
    }
}

#[async_trait]
impl PluginCredentialRepository for DieselPluginCredentialRepository {
    async fn list_by_user_and_plugin(
        &self,
        user_uuid: Uuid,
        plugin_slug: &str,
    ) -> Result<Vec<PluginCredential>, AppError> {
        let mut conn = self.get_conn().await?;
        let plugin_uuid_opt: Option<Uuid> = plugins::table
            .select(plugins::uuid)
            .filter(plugins::slug.eq(plugin_slug.trim()))
            .filter(plugins::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        let plugin_uuid = match plugin_uuid_opt {
            Some(u) => u,
            None => return Ok(vec![]),
        };

        let rows: Vec<PluginCredentialRow> = plugin_credentials::table
            .filter(plugin_credentials::user_uuid.eq(user_uuid))
            .filter(plugin_credentials::plugin_uuid.eq(plugin_uuid))
            .filter(plugin_credentials::deleted_at.is_null())
            .order(plugin_credentials::credential_name.asc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(PluginCredential::from).collect())
    }

    async fn list_by_user(&self, user_uuid: Uuid) -> Result<Vec<PluginCredential>, AppError> {
        let mut conn = self.get_conn().await?;
        let rows: Vec<PluginCredentialRow> = plugin_credentials::table
            .filter(plugin_credentials::user_uuid.eq(user_uuid))
            .filter(plugin_credentials::deleted_at.is_null())
            .order((
                plugin_credentials::plugin_uuid.asc(),
                plugin_credentials::credential_name.asc(),
            ))
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(PluginCredential::from).collect())
    }

    async fn upsert(
        &self,
        user_uuid: Uuid,
        plugin_slug: &str,
        credential_name: &str,
        encrypted_value: &str,
    ) -> Result<PluginCredential, AppError> {
        let mut conn = self.get_conn().await?;
        let plugin_uuid: Uuid = plugins::table
            .select(plugins::uuid)
            .filter(plugins::slug.eq(plugin_slug.trim()))
            .filter(plugins::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?
            .ok_or(AppError::NotFound)?;

        let existing: Option<PluginCredentialRow> = plugin_credentials::table
            .filter(plugin_credentials::user_uuid.eq(user_uuid))
            .filter(plugin_credentials::plugin_uuid.eq(plugin_uuid))
            .filter(plugin_credentials::credential_name.eq(credential_name.trim()))
            .filter(plugin_credentials::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        let row: PluginCredentialRow = match existing {
            Some(_) => diesel::update(
                plugin_credentials::table
                    .filter(plugin_credentials::user_uuid.eq(user_uuid))
                    .filter(plugin_credentials::plugin_uuid.eq(plugin_uuid))
                    .filter(plugin_credentials::credential_name.eq(credential_name.trim()))
                    .filter(plugin_credentials::deleted_at.is_null()),
            )
            .set((
                plugin_credentials::encrypted_value.eq(encrypted_value),
                plugin_credentials::updated_at.eq(Some(Utc::now())),
            ))
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?,
            None => {
                let new_row = NewPluginCredentialRow {
                    user_uuid,
                    plugin_uuid,
                    credential_name: credential_name.trim(),
                    encrypted_value,
                };
                diesel::insert_into(plugin_credentials::table)
                    .values(&new_row)
                    .get_result(&mut conn)
                    .await
                    .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?
            }
        };

        Ok(PluginCredential::from(row))
    }

    async fn soft_delete(
        &self,
        user_uuid: Uuid,
        plugin_slug: &str,
        credential_name: &str,
    ) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let plugin_uuid: Uuid = plugins::table
            .select(plugins::uuid)
            .filter(plugins::slug.eq(plugin_slug.trim()))
            .filter(plugins::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?
            .ok_or(AppError::NotFound)?;

        let count = diesel::update(
            plugin_credentials::table
                .filter(plugin_credentials::user_uuid.eq(user_uuid))
                .filter(plugin_credentials::plugin_uuid.eq(plugin_uuid))
                .filter(plugin_credentials::credential_name.eq(credential_name.trim()))
                .filter(plugin_credentials::deleted_at.is_null()),
        )
        .set((
            plugin_credentials::deleted_at.eq(Some(Utc::now())),
            plugin_credentials::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        if count == 0 {
            return Err(AppError::NotFound);
        }
        Ok(())
    }
}
