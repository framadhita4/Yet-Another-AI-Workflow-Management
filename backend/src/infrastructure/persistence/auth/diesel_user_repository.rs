use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::user_repository::UserRepository;
use crate::domain::entities::audit::AuditFields;
use crate::domain::entities::user::User;
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::users;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = users)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct UserRow {
    id: i64,
    uuid: Uuid,
    email: String,
    password_hash: Option<String>,
    name: String,
    username: String,
    google_id: Option<String>,
    created_at: DateTime<Utc>,
    created_by: String,
    updated_at: Option<DateTime<Utc>>,
    updated_by: Option<String>,
    deleted_at: Option<DateTime<Utc>>,
    deleted_by: Option<String>,
}

impl From<UserRow> for User {
    fn from(row: UserRow) -> Self {
        Self {
            uuid: row.uuid,
            audit: AuditFields {
                created_at: row.created_at,
                created_by: row.created_by,
                updated_at: row.updated_at,
                updated_by: row.updated_by,
                deleted_at: row.deleted_at,
                deleted_by: row.deleted_by,
            },
            email: row.email,
            username: row.username,
            password_hash: row.password_hash,
            google_id: row.google_id,
            name: row.name,
        }
    }
}

#[derive(Insertable)]
#[diesel(table_name = users)]
struct NewUserRow<'a> {
    uuid: Uuid,
    email: &'a str,
    username: &'a str,
    password_hash: Option<&'a str>,
    google_id: Option<&'a str>,
    name: &'a str,
    created_by: &'a str,
}

pub struct DieselUserRepository {
    pool: Arc<DbPool>,
}

impl DieselUserRepository {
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
impl UserRepository for DieselUserRepository {
    async fn find_by_uuid(&self, uuid: Uuid) -> Result<Option<User>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<UserRow> = users::table
            .filter(users::uuid.eq(uuid))
            .filter(users::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.map(User::from))
    }

    async fn find_by_email(&self, email: &str) -> Result<Option<User>, AppError> {
        let mut conn = self.get_conn().await?;
        let normalized = email.trim().to_lowercase();
        let row: Option<UserRow> = users::table
            .filter(users::email.eq(normalized))
            .filter(users::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.map(User::from))
    }

    async fn find_by_username(&self, username: &str) -> Result<Option<User>, AppError> {
        let mut conn = self.get_conn().await?;
        let normalized = username.trim();
        let row: Option<UserRow> = users::table
            .filter(users::username.ilike(normalized))
            .filter(users::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.map(User::from))
    }

    async fn find_by_google_id(&self, google_id: &str) -> Result<Option<User>, AppError> {
        let mut conn = self.get_conn().await?;
        let normalized = google_id.trim();
        let row: Option<UserRow> = users::table
            .filter(users::google_id.eq(normalized))
            .filter(users::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.map(User::from))
    }

    async fn create(&self, user: &User) -> Result<User, AppError> {
        let mut conn = self.get_conn().await?;
        let new_row = NewUserRow {
            uuid: user.uuid,
            email: &user.email,
            username: &user.username,
            password_hash: user.password_hash.as_deref(),
            google_id: user.google_id.as_deref(),
            name: &user.name,
            created_by: &user.audit.created_by,
        };

        match diesel::insert_into(users::table)
            .values(&new_row)
            .get_result::<UserRow>(&mut conn)
            .await
        {
            Ok(row) => Ok(User::from(row)),
            Err(diesel::result::Error::DatabaseError(
                diesel::result::DatabaseErrorKind::UniqueViolation,
                info,
            )) => {
                let constraint = info.constraint_name().unwrap_or_default();
                if constraint == "idx_users_email_active" {
                    Err(AppError::Conflict("email already registered".into()))
                } else if constraint == "idx_users_username_active" {
                    Err(AppError::Conflict("username already taken".into()))
                } else if constraint == "idx_users_google_id_active" {
                    Err(AppError::Conflict("google account already linked".into()))
                } else {
                    Err(AppError::Conflict("unique violation".into()))
                }
            }
            Err(e) => Err(AppError::Infra(anyhow::Error::from(e))),
        }
    }

    async fn update(&self, user: &User) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        diesel::update(users::table.filter(users::uuid.eq(user.uuid)))
            .set((
                users::email.eq(&user.email),
                users::username.eq(&user.username),
                users::password_hash.eq(user.password_hash.as_deref()),
                users::google_id.eq(user.google_id.as_deref()),
                users::name.eq(&user.name),
                users::updated_at.eq(user.audit.updated_at),
                users::updated_by.eq(user.audit.updated_by.as_deref()),
                users::deleted_at.eq(user.audit.deleted_at),
                users::deleted_by.eq(user.audit.deleted_by.as_deref()),
            ))
            .execute(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(())
    }
}
