use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::app_repository::AppRepository;
use crate::domain::entities::app::App;
use crate::domain::entities::audit::AuditFields;
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::apps;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = apps)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct AppRow {
    id: i64,
    uuid: Uuid,
    name: String,
    description: Option<String>,
    icon: Option<String>,
    app_type: String,
    created_at: DateTime<Utc>,
    created_by: String,
    updated_at: Option<DateTime<Utc>>,
    updated_by: Option<String>,
    deleted_at: Option<DateTime<Utc>>,
    deleted_by: Option<String>,
}

#[derive(Insertable)]
#[diesel(table_name = apps)]
struct NewAppRow<'a> {
    uuid: Uuid,
    name: &'a str,
    description: Option<&'a str>,
    icon: Option<&'a str>,
    app_type: &'a str,
    created_at: DateTime<Utc>,
    created_by: &'a str,
}

fn row_to_entity(row: AppRow) -> App {
    App {
        uuid: row.uuid,
        name: row.name,
        description: row.description,
        icon: row.icon,
        app_type: row.app_type,
        audit: AuditFields {
            created_at: row.created_at,
            created_by: row.created_by,
            updated_at: row.updated_at,
            updated_by: row.updated_by,
            deleted_at: row.deleted_at,
            deleted_by: row.deleted_by,
        },
    }
}

pub struct DieselAppRepository {
    pool: Arc<DbPool>,
}

impl DieselAppRepository {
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
impl AppRepository for DieselAppRepository {
    async fn list(&self, app_type: Option<&str>) -> Result<Vec<App>, AppError> {
        let mut conn = self.get_conn().await?;
        let mut query = apps::table.filter(apps::deleted_at.is_null()).into_boxed();

        if let Some(t) = app_type {
            query = query.filter(apps::app_type.eq(t));
        }

        let rows: Vec<AppRow> = query
            .order(apps::created_at.desc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(row_to_entity).collect())
    }

    async fn get_by_uuid(&self, uuid: Uuid) -> Result<Option<App>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<AppRow> = apps::table
            .filter(apps::uuid.eq(uuid))
            .filter(apps::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.map(row_to_entity))
    }

    async fn insert(&self, app: &App) -> Result<App, AppError> {
        let mut conn = self.get_conn().await?;
        let new_row = NewAppRow {
            uuid: app.uuid,
            name: &app.name,
            description: app.description.as_deref(),
            icon: app.icon.as_deref(),
            app_type: &app.app_type,
            created_at: app.audit.created_at,
            created_by: &app.audit.created_by,
        };

        let row: AppRow = diesel::insert_into(apps::table)
            .values(&new_row)
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row_to_entity(row))
    }

    async fn update(&self, app: &App) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            apps::table
                .filter(apps::uuid.eq(app.uuid))
                .filter(apps::deleted_at.is_null()),
        )
        .set((
            apps::name.eq(&app.name),
            apps::description.eq(app.description.as_deref()),
            apps::icon.eq(app.icon.as_deref()),
            apps::updated_at.eq(app.audit.updated_at),
            apps::updated_by.eq(app.audit.updated_by.as_deref()),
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
