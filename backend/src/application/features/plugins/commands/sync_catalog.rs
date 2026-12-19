use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::catalog_manifest::catalog_entry_from_yaml;
use crate::application::features::plugins::provider_manifest::BUILTIN_PROVIDER_ENTRIES;
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;

#[derive(Debug, Clone)]
pub struct SyncCatalogCommand {
    pub synced_by: String,
}

impl Command for SyncCatalogCommand {}

#[derive(Debug, Clone, serde::Serialize)]
pub struct SyncCatalogResult {
    pub synced_count: usize,
    pub slugs: Vec<String>,
}

pub struct SyncCatalogCommandHandler<C: CatalogPluginRepository> {
    catalog: Arc<C>,
}

impl<C: CatalogPluginRepository> SyncCatalogCommandHandler<C> {
    pub fn new(catalog: Arc<C>) -> Self {
        Self { catalog }
    }
}

#[async_trait]
impl<C: CatalogPluginRepository + Send + Sync> CommandHandler<SyncCatalogCommand>
    for SyncCatalogCommandHandler<C>
{
    type Output = SyncCatalogResult;

    async fn handle(&self, _command: SyncCatalogCommand) -> Result<SyncCatalogResult, AppError> {
        let mut slugs = Vec::new();

        for entry in BUILTIN_PROVIDER_ENTRIES {
            let (plugin, version) = catalog_entry_from_yaml(entry.slug, entry.yaml)?;
            self.catalog.upsert_plugin(&plugin).await?;
            self.catalog.upsert_version(&version).await?;
            self.catalog
                .set_current_version(&plugin.slug, &plugin.current_version, "catalog-sync")
                .await?;
            slugs.push(plugin.slug);
        }

        Ok(SyncCatalogResult {
            synced_count: slugs.len(),
            slugs,
        })
    }
}
