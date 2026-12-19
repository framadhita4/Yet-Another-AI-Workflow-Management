use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_webhook_token_repository::PluginWebhookTokenRepository;
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::plugin_webhook_tokens;

#[derive(Insertable)]
#[diesel(table_name = plugin_webhook_tokens)]
struct NewWebhookTokenRow<'a> {
    plugin_uuid: Uuid,
    user_uuid: Uuid,
    token: &'a str,
    created_at: DateTime<Utc>,
}

pub struct DieselPluginWebhookTokenRepository {
    pool: Arc<DbPool>,
}

impl DieselPluginWebhookTokenRepository {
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

fn random_token() -> String {
    let mut b = [0u8; 32];
    b[..16].copy_from_slice(Uuid::new_v4().as_bytes());
    b[16..].copy_from_slice(Uuid::new_v4().as_bytes());
    hex::encode(b)
}

#[async_trait]
impl PluginWebhookTokenRepository for DieselPluginWebhookTokenRepository {
    async fn find_active_by_token(&self, token: &str) -> Result<Option<(Uuid, Uuid)>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<(Uuid, Uuid)> = plugin_webhook_tokens::table
            .select((
                plugin_webhook_tokens::plugin_uuid,
                plugin_webhook_tokens::user_uuid,
            ))
            .filter(plugin_webhook_tokens::token.eq(token))
            .filter(plugin_webhook_tokens::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row)
    }

    async fn insert_random_token(
        &self,
        plugin_uuid: Uuid,
        user_uuid: Uuid,
    ) -> Result<String, AppError> {
        let mut conn = self.get_conn().await?;
        for _ in 0..8 {
            let t = random_token();
            let new_row = NewWebhookTokenRow {
                plugin_uuid,
                user_uuid,
                token: &t,
                created_at: Utc::now(),
            };

            let res = diesel::insert_into(plugin_webhook_tokens::table)
                .values(&new_row)
                .execute(&mut conn)
                .await;

            match res {
                Ok(_) => return Ok(t),
                Err(e) => {
                    let msg = e.to_string();
                    if msg.contains("duplicate key") || msg.contains("unique constraint") {
                        continue;
                    }
                    return Err(AppError::Infra(anyhow::Error::from(e)));
                }
            }
        }

        Err(AppError::Infra(anyhow::anyhow!(
            "failed to generate unique webhook token"
        )))
    }
}
