use std::sync::Arc;

use async_trait::async_trait;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::marketplace_plugin_dto::MarketplacePluginDto;
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;
use crate::domain::entities::catalog_plugin::CatalogPlugin;

#[derive(Debug, Clone)]
pub struct SearchMarketplaceQuery {
    pub search: Option<String>,
    pub category: Option<String>,
    pub plugin_type: Option<String>,
}

impl Query for SearchMarketplaceQuery {}

pub struct SearchMarketplaceQueryHandler<R: CatalogPluginRepository + ?Sized> {
    catalog: Arc<R>,
}

impl<R: CatalogPluginRepository + ?Sized> SearchMarketplaceQueryHandler<R> {
    pub fn new(catalog: Arc<R>) -> Self {
        Self { catalog }
    }
}

#[async_trait]
impl<R: CatalogPluginRepository + ?Sized> QueryHandler<SearchMarketplaceQuery>
    for SearchMarketplaceQueryHandler<R>
{
    type Output = Vec<MarketplacePluginDto>;

    async fn handle(
        &self,
        query: SearchMarketplaceQuery,
    ) -> Result<Vec<MarketplacePluginDto>, AppError> {
        let mut results = self
            .catalog
            .list(query.plugin_type.as_deref(), query.category.as_deref())
            .await?
            .into_iter()
            .map(catalog_to_marketplace_dto)
            .collect::<Vec<_>>();

        if let Some(ref q) = query.search {
            let q = q.to_lowercase();
            results.retain(|p| {
                p.name.to_lowercase().contains(&q)
                    || p.display_name.to_lowercase().contains(&q)
                    || p.description
                        .as_deref()
                        .map(|d| d.to_lowercase().contains(&q))
                        .unwrap_or(false)
            });
        }

        Ok(results)
    }
}

pub fn catalog_to_marketplace_dto(plugin: CatalogPlugin) -> MarketplacePluginDto {
    let manifest: serde_json::Value =
        serde_json::from_str(&plugin.manifest_json).unwrap_or_default();

    let name = manifest["name"]
        .as_str()
        .unwrap_or_else(|| plugin.slug.split(':').last().unwrap_or(&plugin.slug))
        .to_string();
    let display_name = manifest["display_name"]
        .as_str()
        .unwrap_or(&plugin.display_name)
        .to_string();
    let description = manifest["description"]
        .as_str()
        .map(str::to_string)
        .or(plugin.description);
    let icon_url = manifest["icon_url"].as_str().map(str::to_string);
    let tags = manifest["tags"]
        .as_array()
        .map(|arr| {
            arr.iter()
                .filter_map(|v| v.as_str().map(str::to_string))
                .collect()
        })
        .unwrap_or_default();

    MarketplacePluginDto {
        slug: plugin.slug,
        name,
        display_name,
        description,
        author: plugin.author,
        version: plugin.current_version,
        plugin_type: plugin.plugin_type.as_str().to_string(),
        category: plugin.category,
        icon_url,
        is_signed: plugin.is_signed,
        download_count: 0,
        tags,
    }
}
