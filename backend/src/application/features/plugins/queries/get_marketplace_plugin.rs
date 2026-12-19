use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::marketplace_plugin_dto::MarketplacePluginDto;
use crate::application::features::plugins::queries::search_marketplace::catalog_to_marketplace_dto;
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;

#[derive(Debug, Clone)]
pub struct GetMarketplacePluginQuery {
    pub slug: String,
}

impl Query for GetMarketplacePluginQuery {}

pub struct GetMarketplacePluginQueryHandler<R: CatalogPluginRepository + ?Sized> {
    catalog: Arc<R>,
}

impl<R: CatalogPluginRepository + ?Sized> GetMarketplacePluginQueryHandler<R> {
    pub fn new(catalog: Arc<R>) -> Self {
        Self { catalog }
    }
}

#[async_trait]
impl<R: CatalogPluginRepository + ?Sized> QueryHandler<GetMarketplacePluginQuery>
    for GetMarketplacePluginQueryHandler<R>
{
    type Output = Option<MarketplacePluginDto>;

    async fn handle(
        &self,
        query: GetMarketplacePluginQuery,
    ) -> Result<Option<MarketplacePluginDto>, AppError> {
        let plugin = self.catalog.get_by_slug(query.slug.trim()).await?;
        Ok(plugin.map(catalog_to_marketplace_dto))
    }
}
