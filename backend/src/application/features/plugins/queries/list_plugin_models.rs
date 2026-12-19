use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::plugin_model_dto::PluginModelDto;
use crate::application::features::plugins::provider_manifest::{
    effective_manifest_json, parse_models_from_manifest_json,
};
use crate::application::ports::repositories::plugin_repository::PluginRepository;

#[derive(Debug, Clone)]
pub struct ListPluginModelsQuery {
    pub user_uuid: Uuid,
    pub plugin_slug: String,
    pub category: Option<String>,
}

impl Query for ListPluginModelsQuery {}

pub struct ListPluginModelsQueryHandler<R>
where
    R: PluginRepository,
{
    plugins: Arc<R>,
}

impl<R> ListPluginModelsQueryHandler<R>
where
    R: PluginRepository,
{
    pub fn new(plugins: Arc<R>) -> Self {
        Self { plugins }
    }
}

#[async_trait]
impl<R> QueryHandler<ListPluginModelsQuery> for ListPluginModelsQueryHandler<R>
where
    R: PluginRepository,
{
    type Output = Vec<PluginModelDto>;

    async fn handle(&self, query: ListPluginModelsQuery) -> Result<Vec<PluginModelDto>, AppError> {
        let _ = query.user_uuid;

        let plugin = self
            .plugins
            .get_by_slug(&query.plugin_slug)
            .await?
            .ok_or(AppError::NotFound)?;

        if plugin.plugin_type.as_str() != "model_provider" {
            return Err(AppError::Validation(
                "plugin is not a model provider".to_string(),
            ));
        }

        if plugin.install_status == crate::domain::entities::plugin::InstallStatus::Incompatible {
            return Err(AppError::Validation(
                "plugin version is incompatible with the system; upgrade or reinstall".into(),
            ));
        }

        let manifest_str = effective_manifest_json(&plugin)?;
        let mut models = parse_models_from_manifest_json(&manifest_str)?;

        if let Some(category) = query.category.as_deref() {
            let category = category.trim().to_lowercase();
            if !category.is_empty() {
                models.retain(|m| m.category == category);
            }
        }

        Ok(models)
    }
}
