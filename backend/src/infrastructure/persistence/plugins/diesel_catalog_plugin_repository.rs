use std::sync::Arc;

use async_trait::async_trait;
use chrono::{DateTime, Utc};
use diesel::upsert::excluded;
use diesel::prelude::*;
use diesel_async::RunQueryDsl;
use uuid::Uuid;

use crate::application::errors::app_error::AppError;
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;
use crate::domain::entities::catalog_plugin::{CatalogPlugin, PublishStatus};
use crate::domain::entities::catalog_plugin_version::{CatalogPluginVersion, VersionStatus};
use crate::domain::entities::plugin::{PluginType, SignatureStatus};
use crate::infrastructure::persistence::app_db::DbPool;
use crate::infrastructure::persistence::schema::{catalog_plugin_versions, catalog_plugins};

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = catalog_plugins)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct CatalogPluginRow {
    id: i64,
    uuid: Uuid,
    slug: String,
    plugin_type: String,
    display_name: String,
    category: String,
    current_version: String,
    publish_status: String,
    author: String,
    description: Option<String>,
    is_signed: bool,
    signature_status: String,
    created_at: DateTime<Utc>,
    created_by: String,
    updated_at: Option<DateTime<Utc>>,
    updated_by: Option<String>,
    deleted_at: Option<DateTime<Utc>>,
    deleted_by: Option<String>,
}

#[derive(Insertable)]
#[diesel(table_name = catalog_plugins)]
struct NewCatalogPluginRow<'a> {
    uuid: Uuid,
    slug: &'a str,
    plugin_type: &'a str,
    display_name: &'a str,
    category: &'a str,
    current_version: &'a str,
    publish_status: &'a str,
    author: &'a str,
    description: Option<&'a str>,
    is_signed: bool,
    signature_status: &'a str,
    created_by: &'a str,
}

#[derive(Debug, Clone, Queryable, Selectable)]
#[diesel(table_name = catalog_plugin_versions)]
#[diesel(check_for_backend(diesel::pg::Pg))]
struct CatalogVersionRow {
    id: i64,
    uuid: Uuid,
    plugin_slug: String,
    version: String,
    manifest_json: serde_json::Value,
    manifest_hash: String,
    release_notes: Option<String>,
    min_backend_version: Option<String>,
    min_daemon_version: Option<String>,
    version_status: String,
    published_at: DateTime<Utc>,
    created_at: DateTime<Utc>,
    created_by: String,
    updated_at: Option<DateTime<Utc>>,
    updated_by: Option<String>,
    deleted_at: Option<DateTime<Utc>>,
    deleted_by: Option<String>,
}

#[derive(Insertable)]
#[diesel(table_name = catalog_plugin_versions)]
struct NewCatalogVersionRow<'a> {
    uuid: Uuid,
    plugin_slug: &'a str,
    version: &'a str,
    manifest_json: serde_json::Value,
    manifest_hash: &'a str,
    release_notes: Option<&'a str>,
    min_backend_version: Option<&'a str>,
    min_daemon_version: Option<&'a str>,
    version_status: &'a str,
    created_by: &'a str,
}

fn tuple_to_catalog(
    uuid: Uuid,
    slug: String,
    plugin_type: String,
    display_name: String,
    category: String,
    current_version: String,
    publish_status: String,
    author: String,
    description: Option<String>,
    is_signed: bool,
    signature_status: String,
    manifest_json: serde_json::Value,
    created_at: DateTime<Utc>,
) -> Result<CatalogPlugin, AppError> {
    CatalogPlugin::new(
        uuid,
        slug,
        PluginType::try_from(plugin_type.as_str()).map_err(AppError::Domain)?,
        display_name,
        category,
        current_version,
        PublishStatus::try_from(publish_status.as_str()).map_err(AppError::Domain)?,
        author,
        description,
        is_signed,
        SignatureStatus::try_from(signature_status.as_str()).map_err(AppError::Domain)?,
        manifest_json.to_string(),
        created_at,
    )
    .map_err(AppError::Domain)
}

fn version_row_to_domain(row: CatalogVersionRow) -> Result<CatalogPluginVersion, AppError> {
    Ok(CatalogPluginVersion {
        uuid: row.uuid,
        plugin_slug: row.plugin_slug,
        version: row.version,
        manifest_json: row.manifest_json.to_string(),
        manifest_hash: row.manifest_hash,
        release_notes: row.release_notes,
        min_backend_version: row.min_backend_version,
        min_daemon_version: row.min_daemon_version,
        version_status: VersionStatus::try_from(row.version_status.as_str())
            .map_err(AppError::Domain)?,
        published_at: row.published_at,
    })
}

pub struct DieselCatalogPluginRepository {
    pool: Arc<DbPool>,
}

impl DieselCatalogPluginRepository {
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

    async fn manifest_for_slug_version(
        &self,
        slug: &str,
        version: &str,
    ) -> Result<serde_json::Value, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<serde_json::Value> = catalog_plugin_versions::table
            .select(catalog_plugin_versions::manifest_json)
            .filter(catalog_plugin_versions::plugin_slug.eq(slug.trim()))
            .filter(catalog_plugin_versions::version.eq(version.trim()))
            .filter(catalog_plugin_versions::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row.ok_or(AppError::NotFound)
    }
}

#[async_trait]
impl CatalogPluginRepository for DieselCatalogPluginRepository {
    async fn list(
        &self,
        plugin_type: Option<&str>,
        category: Option<&str>,
    ) -> Result<Vec<CatalogPlugin>, AppError> {
        let mut conn = self.get_conn().await?;
        let mut query = catalog_plugins::table
            .inner_join(
                catalog_plugin_versions::table.on(
                    catalog_plugin_versions::plugin_slug
                        .eq(catalog_plugins::slug)
                        .and(catalog_plugin_versions::version.eq(catalog_plugins::current_version))
                        .and(catalog_plugin_versions::deleted_at.is_null()),
                ),
            )
            .filter(catalog_plugins::deleted_at.is_null())
            .into_boxed();

        if let Some(pt) = plugin_type {
            query = query.filter(catalog_plugins::plugin_type.eq(pt));
        }
        if let Some(cat) = category {
            query = query.filter(catalog_plugins::category.eq(cat));
        }

        type QueryResult = (
            Uuid,
            String,
            String,
            String,
            String,
            String,
            String,
            String,
            Option<String>,
            bool,
            String,
            serde_json::Value,
            DateTime<Utc>,
        );

        let rows: Vec<QueryResult> = query
            .select((
                catalog_plugins::uuid,
                catalog_plugins::slug,
                catalog_plugins::plugin_type,
                catalog_plugins::display_name,
                catalog_plugins::category,
                catalog_plugins::current_version,
                catalog_plugins::publish_status,
                catalog_plugins::author,
                catalog_plugins::description,
                catalog_plugins::is_signed,
                catalog_plugins::signature_status,
                catalog_plugin_versions::manifest_json,
                catalog_plugins::created_at,
            ))
            .order(catalog_plugins::slug.asc())
            .load(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        rows.into_iter()
            .map(|r| {
                tuple_to_catalog(
                    r.0, r.1, r.2, r.3, r.4, r.5, r.6, r.7, r.8, r.9, r.10, r.11, r.12,
                )
            })
            .collect()
    }

    async fn get_by_slug(&self, slug: &str) -> Result<Option<CatalogPlugin>, AppError> {
        let mut conn = self.get_conn().await?;
        type QueryResult = (
            Uuid,
            String,
            String,
            String,
            String,
            String,
            String,
            String,
            Option<String>,
            bool,
            String,
            serde_json::Value,
            DateTime<Utc>,
        );

        let row: Option<QueryResult> = catalog_plugins::table
            .inner_join(
                catalog_plugin_versions::table.on(
                    catalog_plugin_versions::plugin_slug
                        .eq(catalog_plugins::slug)
                        .and(catalog_plugin_versions::version.eq(catalog_plugins::current_version))
                        .and(catalog_plugin_versions::deleted_at.is_null()),
                ),
            )
            .filter(catalog_plugins::slug.eq(slug.trim()))
            .filter(catalog_plugins::deleted_at.is_null())
            .select((
                catalog_plugins::uuid,
                catalog_plugins::slug,
                catalog_plugins::plugin_type,
                catalog_plugins::display_name,
                catalog_plugins::category,
                catalog_plugins::current_version,
                catalog_plugins::publish_status,
                catalog_plugins::author,
                catalog_plugins::description,
                catalog_plugins::is_signed,
                catalog_plugins::signature_status,
                catalog_plugin_versions::manifest_json,
                catalog_plugins::created_at,
            ))
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row.map(|r| {
            tuple_to_catalog(
                r.0, r.1, r.2, r.3, r.4, r.5, r.6, r.7, r.8, r.9, r.10, r.11, r.12,
            )
        })
        .transpose()
    }

    async fn get_version(
        &self,
        plugin_slug: &str,
        version: &str,
    ) -> Result<Option<CatalogPluginVersion>, AppError> {
        let mut conn = self.get_conn().await?;
        let row: Option<CatalogVersionRow> = catalog_plugin_versions::table
            .filter(catalog_plugin_versions::plugin_slug.eq(plugin_slug.trim()))
            .filter(catalog_plugin_versions::version.eq(version.trim()))
            .filter(catalog_plugin_versions::deleted_at.is_null())
            .first(&mut conn)
            .await
            .optional()
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        row.map(version_row_to_domain).transpose()
    }

    async fn upsert_plugin(&self, plugin: &CatalogPlugin) -> Result<CatalogPlugin, AppError> {
        let mut conn = self.get_conn().await?;
        let new_row = NewCatalogPluginRow {
            uuid: plugin.uuid,
            slug: &plugin.slug,
            plugin_type: plugin.plugin_type.as_str(),
            display_name: &plugin.display_name,
            category: &plugin.category,
            current_version: &plugin.current_version,
            publish_status: plugin.publish_status.as_str(),
            author: &plugin.author,
            description: plugin.description.as_deref(),
            is_signed: plugin.is_signed,
            signature_status: plugin.signature_status.as_str(),
            created_by: "catalog-sync",
        };

        diesel::insert_into(catalog_plugins::table)
            .values(&new_row)
            .on_conflict(catalog_plugins::slug)
            .do_update()
            .set((
                catalog_plugins::plugin_type.eq(excluded(catalog_plugins::plugin_type)),
                catalog_plugins::display_name.eq(excluded(catalog_plugins::display_name)),
                catalog_plugins::category.eq(excluded(catalog_plugins::category)),
                catalog_plugins::current_version.eq(excluded(catalog_plugins::current_version)),
                catalog_plugins::publish_status.eq(excluded(catalog_plugins::publish_status)),
                catalog_plugins::author.eq(excluded(catalog_plugins::author)),
                catalog_plugins::description.eq(excluded(catalog_plugins::description)),
                catalog_plugins::is_signed.eq(excluded(catalog_plugins::is_signed)),
                catalog_plugins::signature_status.eq(excluded(catalog_plugins::signature_status)),
                catalog_plugins::updated_at.eq(Some(Utc::now())),
                catalog_plugins::updated_by.eq(Some("catalog-sync")),
                catalog_plugins::deleted_at.eq(None::<DateTime<Utc>>),
                catalog_plugins::deleted_by.eq(None::<String>),
            ))
            .execute(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        match self
            .manifest_for_slug_version(&plugin.slug, &plugin.current_version)
            .await
        {
            Ok(manifest) => {
                let mut updated = plugin.clone();
                updated.manifest_json = manifest.to_string();
                Ok(updated)
            }
            Err(AppError::NotFound) => Ok(plugin.clone()),
            Err(e) => Err(e),
        }
    }

    async fn upsert_version(
        &self,
        version: &CatalogPluginVersion,
    ) -> Result<CatalogPluginVersion, AppError> {
        let mut conn = self.get_conn().await?;
        let manifest = serde_json::from_str::<serde_json::Value>(&version.manifest_json)
            .unwrap_or(serde_json::Value::Object(serde_json::Map::new()));

        let new_row = NewCatalogVersionRow {
            uuid: version.uuid,
            plugin_slug: &version.plugin_slug,
            version: &version.version,
            manifest_json: manifest,
            manifest_hash: &version.manifest_hash,
            release_notes: version.release_notes.as_deref(),
            min_backend_version: version.min_backend_version.as_deref(),
            min_daemon_version: version.min_daemon_version.as_deref(),
            version_status: version.version_status.as_str(),
            created_by: "catalog-sync",
        };

        let row: CatalogVersionRow = diesel::insert_into(catalog_plugin_versions::table)
            .values(&new_row)
            .on_conflict((
                catalog_plugin_versions::plugin_slug,
                catalog_plugin_versions::version,
            ))
            .do_update()
            .set((
                catalog_plugin_versions::manifest_json
                    .eq(excluded(catalog_plugin_versions::manifest_json)),
                catalog_plugin_versions::manifest_hash
                    .eq(excluded(catalog_plugin_versions::manifest_hash)),
                catalog_plugin_versions::release_notes
                    .eq(excluded(catalog_plugin_versions::release_notes)),
                catalog_plugin_versions::min_backend_version
                    .eq(excluded(catalog_plugin_versions::min_backend_version)),
                catalog_plugin_versions::min_daemon_version
                    .eq(excluded(catalog_plugin_versions::min_daemon_version)),
                catalog_plugin_versions::version_status
                    .eq(excluded(catalog_plugin_versions::version_status)),
                catalog_plugin_versions::updated_at.eq(Some(Utc::now())),
                catalog_plugin_versions::updated_by.eq(Some("catalog-sync")),
                catalog_plugin_versions::deleted_at.eq(None::<DateTime<Utc>>),
            ))
            .get_result(&mut conn)
            .await
            .map_err(|e| AppError::Infra(anyhow::anyhow!("{e}")))?;

        version_row_to_domain(row)
    }

    async fn set_current_version(
        &self,
        plugin_slug: &str,
        version: &str,
        updated_by: &str,
    ) -> Result<(), AppError> {
        let mut conn = self.get_conn().await?;
        let count = diesel::update(
            catalog_plugins::table
                .filter(catalog_plugins::slug.eq(plugin_slug.trim()))
                .filter(catalog_plugins::deleted_at.is_null()),
        )
        .set((
            catalog_plugins::current_version.eq(version.trim()),
            catalog_plugins::updated_at.eq(Some(Utc::now())),
            catalog_plugins::updated_by.eq(Some(updated_by)),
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
