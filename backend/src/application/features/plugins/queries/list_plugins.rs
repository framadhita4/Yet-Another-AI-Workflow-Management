use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::plugin_dto::PluginDto;
use crate::application::features::plugins::plugin_status::plugin_to_dto_with_catalog;
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;
use crate::application::ports::repositories::plugin_repository::PluginRepository;

#[derive(Debug, Clone)]
pub struct ListPluginsQuery {
    pub plugin_type: Option<String>,
    pub category: Option<String>,
    pub enabled: Option<bool>,
}

impl Query for ListPluginsQuery {}

pub struct ListPluginsQueryHandler<P, C> {
    plugins: Arc<P>,
    catalog: Arc<C>,
}

impl<P, C> ListPluginsQueryHandler<P, C> {
    pub fn new(plugins: Arc<P>, catalog: Arc<C>) -> Self {
        Self { plugins, catalog }
    }
}

#[async_trait]
impl<P, C> QueryHandler<ListPluginsQuery> for ListPluginsQueryHandler<P, C>
where
    P: PluginRepository,
    C: CatalogPluginRepository,
{
    type Output = Vec<PluginDto>;

    async fn handle(&self, query: ListPluginsQuery) -> Result<Vec<PluginDto>, AppError> {
        let plugins = self
            .plugins
            .list(
                query.plugin_type.as_deref(),
                query.category.as_deref(),
                query.enabled.as_ref(),
            )
            .await?;

        let mut out = Vec::with_capacity(plugins.len());
        for plugin in plugins {
            out.push(plugin_to_dto_with_catalog(self.catalog.as_ref(), plugin).await?);
        }
        Ok(out)
    }
}
