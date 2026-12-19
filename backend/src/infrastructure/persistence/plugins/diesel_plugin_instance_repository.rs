use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_instance_repository::PluginInstanceRepository;
use crate::domain::entities::plugin_instance::{InstanceStatus, PluginInstance, RuntimeType};
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::plugin_instances;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = plugin_instances)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct PluginInstanceRow {
    id: i64,
    uuid: Uuid,
    plugin_uuid: Uuid,
    runtime_type: String,
    status: String,
    pid: Option<i32>,
    port: Option<i32>,
    started_at: Option<DateTime<Utc>>,
    last_heartbeat: Option<DateTime<Utc>>,
    created_at: DateTime<Utc>,
    updated_at: Option<DateTime<Utc>>,
    deleted_at: Option<DateTime<Utc>>,
}

#[derive(Insertable)]
#[diesel(table_name = plugin_instances)]
struct NewPluginInstanceRow<'a> {
    plugin_uuid: Uuid,
    runtime_type: &'a str,
    status: &'a str,
    pid: Option<i32>,
    port: Option<i32>,
    started_at: Option<DateTime<Utc>>,
    last_heartbeat: Option<DateTime<Utc>>,
    created_at: DateTime<Utc>,
}

fn row_to_instance(row: PluginInstanceRow) -> Result<PluginInstance, AppError> {
    let runtime_type =
        RuntimeType::try_from(row.runtime_type.as_str()).map_err(AppError::Domain)?;
    let status = InstanceStatus::try_from(row.status.as_str()).map_err(AppError::Domain)?;

    Ok(PluginInstance {
        uuid: row.uuid,
        plugin_uuid: row.plugin_uuid,
        runtime_type,
        status,
        pid: row.pid,
        port: row.port,
        started_at: row.started_at,
        last_heartbeat: row.last_heartbeat,
        created_at: row.created_at,
        updated_at: row.updated_at,
        deleted_at: row.deleted_at,
    })
}

pub struct DieselPluginInstanceRepository {
    pool: Arc<DbPool>,
}

impl DieselPluginInstanceRepository {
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
impl PluginInstanceRepository for DieselPluginInstanceRepository {
    async fn get_by_plugin_uuid(
        &self,
        plugin_uuid: Uuid,
    ) -> Result<Option<PluginInstance>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<PluginInstanceRow> = plugin_instances::table
            .filter(plugin_instances::plugin_uuid.eq(plugin_uuid))
            .filter(plugin_instances::deleted_at.is_null())
            .order(plugin_instances::created_at.desc())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row.map(row_to_instance).transpose()
    }

    async fn upsert_status(
        &self,
        plugin_uuid: Uuid,
        status: &InstanceStatus,
        pid: Option<i32>,
        port: Option<i32>,
    ) -> Result<PluginInstance, AppError> {
        let mut conn = self.get_conn().await?;
        let now = Utc::now();
        let is_running = status.as_str() == "running";

        let existing: Option<PluginInstanceRow> = plugin_instances::table
            .filter(plugin_instances::plugin_uuid.eq(plugin_uuid))
            .filter(plugin_instances::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        let row: PluginInstanceRow = match existing {
            Some(inst) => {
                let started_at = if is_running && inst.started_at.is_none() {
                    Some(now)
                } else {
                    inst.started_at
                };
                let last_heartbeat = if is_running {
                    Some(now)
                } else {
                    inst.last_heartbeat
                };

                diesel::update(plugin_instances::table.filter(plugin_instances::id.eq(inst.id)))
                    .set((
                        plugin_instances::status.eq(status.as_str()),
                        plugin_instances::pid.eq(pid),
                        plugin_instances::port.eq(port),
                        plugin_instances::started_at.eq(started_at),
                        plugin_instances::last_heartbeat.eq(last_heartbeat),
                        plugin_instances::updated_at.eq(Some(now)),
                    ))
                    .get_result(&mut conn)
                    .await
                    .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?
            }
            None => {
                let started_at = if is_running { Some(now) } else { None };
                let last_heartbeat = if is_running { Some(now) } else { None };

                let new_row = NewPluginInstanceRow {
                    plugin_uuid,
                    runtime_type: "local",
                    status: status.as_str(),
                    pid,
                    port,
                    started_at,
                    last_heartbeat,
                    created_at: now,
                };

                diesel::insert_into(plugin_instances::table)
                    .values(&new_row)
                    .get_result(&mut conn)
                    .await
                    .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?
            }
        };

        row_to_instance(row)
    }

    async fn update_heartbeat(&self, plugin_uuid: Uuid) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        diesel::update(
            plugin_instances::table
                .filter(plugin_instances::plugin_uuid.eq(plugin_uuid))
                .filter(plugin_instances::deleted_at.is_null()),
        )
        .set((
            plugin_instances::last_heartbeat.eq(Some(Utc::now())),
            plugin_instances::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(())
    }

    async fn soft_delete_by_plugin(&self, plugin_uuid: Uuid) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        diesel::update(
            plugin_instances::table
                .filter(plugin_instances::plugin_uuid.eq(plugin_uuid))
                .filter(plugin_instances::deleted_at.is_null()),
        )
        .set((
            plugin_instances::deleted_at.eq(Some(Utc::now())),
            plugin_instances::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(())
    }
}
