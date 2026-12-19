use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::plugin_dto::PluginDto;
use crate::application::features::plugins::dto::plugin_instance_dto::PluginInstanceDto;
use crate::application::features::plugins::plugin_status::plugin_to_dto_with_catalog;
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;
use crate::application::ports::repositories::plugin_instance_repository::PluginInstanceRepository;
use crate::application::ports::repositories::plugin_repository::PluginRepository;

#[derive(Debug, Clone)]
pub struct GetPluginQuery {
    pub plugin_slug: String,
}

impl Query for GetPluginQuery {}

#[derive(serde::Serialize)]
pub struct GetPluginOutput {
    pub plugin: PluginDto,
    pub instance: Option<PluginInstanceDto>,
}

pub struct GetPluginQueryHandler<P, C, Pi>
where
    P: PluginRepository,
    C: CatalogPluginRepository,
    Pi: PluginInstanceRepository,
{
    plugins: Arc<P>,
    catalog: Arc<C>,
    instances: Arc<Pi>,
}

impl<P, C, Pi> GetPluginQueryHandler<P, C, Pi>
where
    P: PluginRepository,
    C: CatalogPluginRepository,
    Pi: PluginInstanceRepository,
{
    pub fn new(plugins: Arc<P>, catalog: Arc<C>, instances: Arc<Pi>) -> Self {
        Self {
            plugins,
            catalog,
            instances,
        }
    }
}

#[async_trait]
impl<P, C, Pi> QueryHandler<GetPluginQuery> for GetPluginQueryHandler<P, C, Pi>
where
    P: PluginRepository,
    C: CatalogPluginRepository,
    Pi: PluginInstanceRepository,
{
    type Output = GetPluginOutput;

    async fn handle(&self, query: GetPluginQuery) -> Result<GetPluginOutput, AppError> {
        let plugin = self
            .plugins
            .get_by_slug(&query.plugin_slug)
            .await?
            .ok_or(AppError::NotFound)?;

        let plugin_dto = plugin_to_dto_with_catalog(self.catalog.as_ref(), plugin.clone()).await?;

        let instance = self
            .instances
            .get_by_plugin_uuid(plugin.uuid)
            .await?
            .map(PluginInstanceDto::from);

        Ok(GetPluginOutput {
            plugin: plugin_dto,
            instance,
        })
    }
}
