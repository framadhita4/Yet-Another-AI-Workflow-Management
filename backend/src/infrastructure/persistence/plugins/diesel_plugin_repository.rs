use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::domain::entities::audit::AuditFields;
use crate::domain::entities::plugin::{
    AutoUpdateMode, InstallSource, InstallStatus, Plugin, PluginType, SignatureStatus,
};
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::plugins;

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = plugins)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct PluginRow {
    id: i64,
    uuid: Uuid,
    slug: String,
    version: String,
    pinned_version: String,
    manifest_json: serde_json::Value,
    plugin_type: String,
    category: String,
    is_signed: bool,
    signature_status: String,
    is_enabled: bool,
    install_source: String,
    auto_update_mode: String,
    install_status: String,
    installed_by: String,
    package_path: Option<String>,
    last_checked_at: Option<DateTime<Utc>>,
    last_error: Option<String>,
    installed_at: DateTime<Utc>,
    created_at: DateTime<Utc>,
    created_by: String,
    updated_at: Option<DateTime<Utc>>,
    updated_by: Option<String>,
    deleted_at: Option<DateTime<Utc>>,
    deleted_by: Option<String>,
}

#[derive(Insertable)]
#[diesel(table_name = plugins)]
struct NewPluginRow<'a> {
    uuid: Uuid,
    slug: &'a str,
    version: &'a str,
    pinned_version: &'a str,
    manifest_json: serde_json::Value,
    plugin_type: &'a str,
    category: &'a str,
    is_signed: bool,
    signature_status: &'a str,
    is_enabled: bool,
    install_source: &'a str,
    auto_update_mode: &'a str,
    install_status: &'a str,
    installed_by: &'a str,
    package_path: Option<&'a str>,
    installed_at: DateTime<Utc>,
    created_at: DateTime<Utc>,
    created_by: &'a str,
}

fn row_to_plugin(row: PluginRow) -> Result<Plugin, AppError> {
    let plugin_type = PluginType::try_from(row.plugin_type.as_str()).map_err(AppError::Domain)?;
    let signature_status =
        SignatureStatus::try_from(row.signature_status.as_str()).map_err(AppError::Domain)?;
    let install_source =
        InstallSource::try_from(row.install_source.as_str()).map_err(AppError::Domain)?;
    let auto_update_mode =
        AutoUpdateMode::try_from(row.auto_update_mode.as_str()).map_err(AppError::Domain)?;
    let install_status =
        InstallStatus::try_from(row.install_status.as_str()).map_err(AppError::Domain)?;

    Ok(Plugin {
        uuid: row.uuid,
        slug: row.slug,
        version: row.version,
        pinned_version: row.pinned_version,
        manifest_json: row.manifest_json.to_string(),
        plugin_type,
        category: row.category,
        is_signed: row.is_signed,
        signature_status,
        is_enabled: row.is_enabled,
        install_source,
        auto_update_mode,
        install_status,
        installed_by: row.installed_by,
        package_path: row.package_path,
        installed_at: row.installed_at,
        last_checked_at: row.last_checked_at,
        last_error: row.last_error,
        audit: AuditFields {
            created_at: row.created_at,
            created_by: row.created_by,
            updated_at: row.updated_at,
            updated_by: row.updated_by,
            deleted_at: row.deleted_at,
            deleted_by: row.deleted_by,
        },
    })
}

pub struct DieselPluginRepository {
    pool: Arc<DbPool>,
}

impl DieselPluginRepository {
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
impl PluginRepository for DieselPluginRepository {
    async fn list(
        &self,
        plugin_type: Option<&str>,
        category: Option<&str>,
        enabled: Option<&bool>,
    ) -> Result<Vec<Plugin>, AppError> {
        let mut conn = self.get_conn().await?;
        let mut query = plugins::table
            .filter(plugins::deleted_at.is_null())
            .into_boxed();

        if let Some(pt) = plugin_type {
            query = query.filter(plugins::plugin_type.eq(pt));
        }
        if let Some(cat) = category {
            query = query.filter(plugins::category.eq(cat));
        }
        if let Some(en) = enabled {
            query = query.filter(plugins::is_enabled.eq(*en));
        }

        let rows: Vec<PluginRow> = query
            .order(plugins::slug.asc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        rows.into_iter().map(row_to_plugin).collect()
    }

    async fn get_by_uuid(&self, uuid: Uuid) -> Result<Option<Plugin>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<PluginRow> = plugins::table
            .filter(plugins::uuid.eq(uuid))
            .filter(plugins::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row.map(row_to_plugin).transpose()
    }

    async fn get_by_slug(&self, slug: &str) -> Result<Option<Plugin>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<PluginRow> = plugins::table
            .filter(plugins::slug.eq(slug.trim()))
            .filter(plugins::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row.map(row_to_plugin).transpose()
    }

    async fn insert(&self, plugin: &Plugin) -> Result<Plugin, AppError> {
        let mut conn = self.get_conn().await?;
        let manifest = serde_json::from_str::<serde_json::Value>(&plugin.manifest_json)
            .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));

        let new_row = NewPluginRow {
            uuid: plugin.uuid,
            slug: &plugin.slug,
            version: &plugin.version,
            pinned_version: &plugin.pinned_version,
            manifest_json: manifest,
            plugin_type: plugin.plugin_type.as_str(),
            category: &plugin.category,
            is_signed: plugin.is_signed,
            signature_status: plugin.signature_status.as_str(),
            is_enabled: plugin.is_enabled,
            install_source: plugin.install_source.as_str(),
            auto_update_mode: plugin.auto_update_mode.as_str(),
            install_status: plugin.install_status.as_str(),
            installed_by: &plugin.installed_by,
            package_path: plugin.package_path.as_deref(),
            installed_at: plugin.installed_at,
            created_at: Utc::now(),
            created_by: &plugin.audit.created_by,
        };

        let row: PluginRow = diesel::insert_into(plugins::table)
            .values(&new_row)
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row_to_plugin(row)
    }

    async fn set_enabled(&self, uuid: Uuid, is_enabled: bool) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            plugins::table
                .filter(plugins::uuid.eq(uuid))
                .filter(plugins::deleted_at.is_null()),
        )
        .set((
            plugins::is_enabled.eq(is_enabled),
            plugins::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        if count == 0 {
            return Err(AppError::NotFound);
        }
        Ok(())
    }

    async fn soft_delete(&self, uuid: Uuid) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            plugins::table
                .filter(plugins::uuid.eq(uuid))
                .filter(plugins::deleted_at.is_null()),
        )
        .set((
            plugins::deleted_at.eq(Some(Utc::now())),
            plugins::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        if count == 0 {
            return Err(AppError::NotFound);
        }
        Ok(())
    }

    async fn exists_by_slug(&self, slug: &str) -> Result<bool, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<Uuid> = plugins::table
            .select(plugins::uuid)
            .filter(plugins::slug.eq(slug.trim()))
            .filter(plugins::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        Ok(row.is_some())
    }

    async fn update_package_path(&self, uuid: Uuid, package_path: &str) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            plugins::table
                .filter(plugins::uuid.eq(uuid))
                .filter(plugins::deleted_at.is_null()),
        )
        .set((
            plugins::package_path.eq(Some(package_path)),
            plugins::updated_at.eq(Some(Utc::now())),
        ))
        .execute(&mut conn)
        .await
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        if count == 0 {
            return Err(AppError::NotFound);
        }
        Ok(())
    }

    async fn update_install_state(
        &self,
        uuid: Uuid,
        pinned_version: &str,
        manifest_json: &str,
        install_status: InstallStatus,
        auto_update_mode: Option<AutoUpdateMode>,
        last_error: Option<&str>,
        updated_by: &str,
    ) -> Result<Plugin, AppError> {
        let mut conn = self.get_conn().await?;
        let manifest = serde_json::from_str::<serde_json::Value>(manifest_json)
            .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));

        let row: PluginRow = if let Some(mode) = auto_update_mode {
            diesel::update(
                plugins::table
                    .filter(plugins::uuid.eq(uuid))
                    .filter(plugins::deleted_at.is_null()),
            )
            .set((
                plugins::version.eq(pinned_version),
                plugins::pinned_version.eq(pinned_version),
                plugins::manifest_json.eq(manifest),
                plugins::install_status.eq(install_status.as_str()),
                plugins::auto_update_mode.eq(mode.as_str()),
                plugins::last_error.eq(last_error),
                plugins::last_checked_at.eq(Some(Utc::now())),
                plugins::updated_at.eq(Some(Utc::now())),
                plugins::updated_by.eq(Some(updated_by)),
            ))
            .get_result(&mut conn)
            .await
        } else {
            diesel::update(
                plugins::table
                    .filter(plugins::uuid.eq(uuid))
                    .filter(plugins::deleted_at.is_null()),
            )
            .set((
                plugins::version.eq(pinned_version),
                plugins::pinned_version.eq(pinned_version),
                plugins::manifest_json.eq(manifest),
                plugins::install_status.eq(install_status.as_str()),
                plugins::last_error.eq(last_error),
                plugins::last_checked_at.eq(Some(Utc::now())),
                plugins::updated_at.eq(Some(Utc::now())),
                plugins::updated_by.eq(Some(updated_by)),
            ))
            .get_result(&mut conn)
            .await
        }
        .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row_to_plugin(row)
    }
}
