use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::plugin_dto::PluginDto;
use crate::application::features::plugins::version_compat::is_update_available;
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;
use crate::domain::entities::plugin::Plugin;

pub async fn plugin_to_dto_with_catalog<C: CatalogPluginRepository + ?Sized>(
    catalog: &C,
    plugin: Plugin,
) -> Result<PluginDto, AppError> {
    let catalog_entry = catalog.get_by_slug(&plugin.slug).await?;
    let (current, update_available) = match catalog_entry {
        Some(c) => {
            let update = is_update_available(&plugin.pinned_version, &c.current_version)?;
            (Some(c.current_version), update)
        }
        None => (None, false),
    };
    Ok(PluginDto::from_plugin_with_catalog(
        plugin,
        current,
        update_available,
    ))
}
