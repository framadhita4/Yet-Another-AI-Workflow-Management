use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::refresh_token_repository::RefreshTokenRepository;
use crate::domain::entities::refresh_token::RefreshToken;
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::refresh_tokens;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = refresh_tokens)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct RefreshTokenRow {
    id: i64,
    uuid: Uuid,
    user_uuid: Uuid,
    token_hash: String,
    expires_at: DateTime<Utc>,
    revoked_at: Option<DateTime<Utc>>,
    created_at: DateTime<Utc>,
}

impl From<RefreshTokenRow> for RefreshToken {
    fn from(row: RefreshTokenRow) -> Self {
        Self {
            uuid: row.uuid,
            user_uuid: row.user_uuid,
            token_hash: row.token_hash,
            expires_at: row.expires_at,
            revoked_at: row.revoked_at,
            created_at: row.created_at,
        }
    }
}

#[derive(Insertable)]
#[diesel(table_name = refresh_tokens)]
struct NewRefreshTokenRow<'a> {
    user_uuid: Uuid,
    token_hash: &'a str,
    expires_at: DateTime<Utc>,
}

pub struct DieselRefreshTokenRepository {
    pool: Arc<DbPool>,
}

impl DieselRefreshTokenRepository {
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
impl RefreshTokenRepository for DieselRefreshTokenRepository {
    async fn create(
        &self,
        user_uuid: Uuid,
        token_hash: String,
        expires_at: DateTime<Utc>,
    ) -> Result<RefreshToken, AppError> {
        let mut conn = self.get_conn().await?;
        let new_row = NewRefreshTokenRow {
            user_uuid,
            token_hash: &token_hash,
            expires_at,
        };

        let row: RefreshTokenRow = diesel::insert_into(refresh_tokens::table)
            .values(&new_row)
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(RefreshToken::from(row))
    }

    async fn find_active_by_hash(
        &self,
        token_hash: &str,
    ) -> Result<Option<RefreshToken>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<RefreshTokenRow> = refresh_tokens::table
            .filter(refresh_tokens::token_hash.eq(token_hash))
            .filter(refresh_tokens::revoked_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.map(RefreshToken::from))
    }

    async fn revoke(&self, uuid: Uuid) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        diesel::update(
            refresh_tokens::table
                .filter(refresh_tokens::uuid.eq(uuid))
                .filter(refresh_tokens::revoked_at.is_null()),
        )
        .set(refresh_tokens::revoked_at.eq(Some(Utc::now())))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(())
    }

    async fn revoke_all_for_user(&self, user_uuid: Uuid) -> Result<u64, AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            refresh_tokens::table
                .filter(refresh_tokens::user_uuid.eq(user_uuid))
                .filter(refresh_tokens::revoked_at.is_null()),
        )
        .set(refresh_tokens::revoked_at.eq(Some(Utc::now())))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(count as u64)
    }
}
