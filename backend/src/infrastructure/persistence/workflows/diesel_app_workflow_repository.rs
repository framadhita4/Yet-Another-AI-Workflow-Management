use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::app_workflow_repository::AppWorkflowRepository;
use crate::domain::entities::app_workflow::AppWorkflow;
use crate::domain::entities::audit::AuditFields;
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::app_workflows;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = app_workflows)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct WorkflowRow {
    id: i64,
    uuid: Uuid,
    app_uuid: Uuid,
    name: String,
    description: Option<String>,
    icon: Option<String>,
    version: i32,
    nodes: serde_json::Value,
    edges: serde_json::Value,
    created_at: DateTime<Utc>,
    created_by: String,
    updated_at: Option<DateTime<Utc>>,
    updated_by: Option<String>,
    deleted_at: Option<DateTime<Utc>>,
    deleted_by: Option<String>,
}

#[derive(Insertable)]
#[diesel(table_name = app_workflows)]
struct NewWorkflowRow<'a> {
    uuid: Uuid,
    app_uuid: Uuid,
    name: &'a str,
    description: Option<&'a str>,
    icon: Option<&'a str>,
    version: i32,
    nodes: serde_json::Value,
    edges: serde_json::Value,
    created_at: DateTime<Utc>,
    created_by: &'a str,
}

fn row_to_entity(row: WorkflowRow) -> AppWorkflow {
    AppWorkflow {
        uuid: row.uuid,
        app_uuid: row.app_uuid,
        name: row.name,
        description: row.description,
        icon: row.icon,
        version: row.version,
        nodes: row.nodes.to_string(),
        edges: row.edges.to_string(),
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

pub struct DieselAppWorkflowRepository {
    pool: Arc<DbPool>,
}

impl DieselAppWorkflowRepository {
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
impl AppWorkflowRepository for DieselAppWorkflowRepository {
    async fn list_by_app(&self, app_uuid: Uuid) -> Result<Vec<AppWorkflow>, AppError> {
        let mut conn = self.get_conn().await?;
        let rows: Vec<WorkflowRow> = app_workflows::table
            .filter(app_workflows::app_uuid.eq(app_uuid))
            .filter(app_workflows::deleted_at.is_null())
            .order(app_workflows::created_at.desc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(rows.into_iter().map(row_to_entity).collect())
    }

    async fn get_by_uuid(
        &self,
        app_uuid: Uuid,
        workflow_uuid: Uuid,
    ) -> Result<Option<AppWorkflow>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<WorkflowRow> = app_workflows::table
            .filter(app_workflows::app_uuid.eq(app_uuid))
            .filter(app_workflows::uuid.eq(workflow_uuid))
            .filter(app_workflows::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.map(row_to_entity))
    }

    async fn insert(&self, workflow: &AppWorkflow) -> Result<AppWorkflow, AppError> {
        let mut conn = self.get_conn().await?;
        let nodes = serde_json::from_str::<serde_json::Value>(&workflow.nodes)
            .unwrap_or(serde_json::Value::Array(vec![]));
        let edges = serde_json::from_str::<serde_json::Value>(&workflow.edges)
            .unwrap_or(serde_json::Value::Array(vec![]));

        let new_row = NewWorkflowRow {
            uuid: workflow.uuid,
            app_uuid: workflow.app_uuid,
            name: &workflow.name,
            description: workflow.description.as_deref(),
            icon: workflow.icon.as_deref(),
            version: workflow.version,
            nodes,
            edges,
            created_at: workflow.audit.created_at,
            created_by: &workflow.audit.created_by,
        };

        let row: WorkflowRow = diesel::insert_into(app_workflows::table)
            .values(&new_row)
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row_to_entity(row))
    }

    async fn update(&self, workflow: &AppWorkflow) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let nodes = serde_json::from_str::<serde_json::Value>(&workflow.nodes)
            .unwrap_or(serde_json::Value::Array(vec![]));
        let edges = serde_json::from_str::<serde_json::Value>(&workflow.edges)
            .unwrap_or(serde_json::Value::Array(vec![]));

        let count = diesel::update(
            app_workflows::table
                .filter(app_workflows::app_uuid.eq(workflow.app_uuid))
                .filter(app_workflows::uuid.eq(workflow.uuid))
                .filter(app_workflows::deleted_at.is_null()),
        )
        .set((
            app_workflows::name.eq(&workflow.name),
            app_workflows::description.eq(workflow.description.as_deref()),
            app_workflows::icon.eq(workflow.icon.as_deref()),
            app_workflows::version.eq(workflow.version),
            app_workflows::nodes.eq(nodes),
            app_workflows::edges.eq(edges),
            app_workflows::updated_at.eq(workflow.audit.updated_at),
            app_workflows::updated_by.eq(workflow.audit.updated_by.as_deref()),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        if count == 0 {
            return Err(AppError::NotFound);
        }
        Ok(())
    }

    async fn soft_delete(
        &self,
        app_uuid: Uuid,
        workflow_uuid: Uuid,
        deleted_by: &str,
    ) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            app_workflows::table
                .filter(app_workflows::app_uuid.eq(app_uuid))
                .filter(app_workflows::uuid.eq(workflow_uuid))
                .filter(app_workflows::deleted_at.is_null()),
        )
        .set((
            app_workflows::deleted_at.eq(Some(Utc::now())),
            app_workflows::deleted_by.eq(Some(deleted_by)),
            app_workflows::updated_at.eq(Some(Utc::now())),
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
