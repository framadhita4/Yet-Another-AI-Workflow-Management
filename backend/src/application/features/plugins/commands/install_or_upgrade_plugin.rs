use std::sync::Arc;

use async_trait::async_trait;
use validator::Validate;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::plugins::dto::plugin_dto::PluginDto;
use crate::application::features::plugins::version_compat::{
    is_compatible_same_major, is_update_available, satisfies_requirement, DEFAULT_BACKEND_VERSION,
};
use crate::application::ports::repositories::catalog_plugin_repository::CatalogPluginRepository;
use crate::application::ports::repositories::plugin_repository::PluginRepository;
use crate::application::ports::services::daemon_client_service::DaemonClientService;
use crate::domain::entities::catalog_plugin_version::VersionStatus;
use crate::domain::entities::plugin::{
    AutoUpdateMode, InstallSource, InstallStatus, Plugin, PluginType, SignatureStatus,
};

#[derive(Debug, Clone, Validate)]
pub struct InstallOrUpgradePluginCommand {
    pub actor: String,
    #[validate(length(min = 1, max = 128))]
    pub slug: String,
    /// When None, installs catalog `current_version`.
    pub version: Option<String>,
    pub auto_update_mode: Option<String>,
    pub force: bool,
    pub accept_unsigned: bool,
    /// GitHub install fields (optional).
    pub github_repo: Option<String>,
    pub github_ref: Option<String>,
    pub github_path: Option<String>,
    pub manifest_json: Option<String>,
    pub plugin_type: Option<String>,
    pub category: Option<String>,
}

impl Command for InstallOrUpgradePluginCommand {}

pub struct InstallOrUpgradePluginCommandHandler<P, C> {
    plugins: Arc<P>,
    catalog: Arc<C>,
    daemon: Arc<dyn DaemonClientService>,
    backend_version: String,
    daemon_version: String,
}

impl<P, C> InstallOrUpgradePluginCommandHandler<P, C>
where
    P: PluginRepository,
    C: CatalogPluginRepository,
{
    pub fn new(plugins: Arc<P>, catalog: Arc<C>, daemon: Arc<dyn DaemonClientService>) -> Self {
        Self {
            plugins,
            catalog,
            daemon,
            backend_version: std::env::var("BACKEND_VERSION")
                .unwrap_or_else(|_| DEFAULT_BACKEND_VERSION.to_string()),
            daemon_version: std::env::var("DAEMON_VERSION")
                .unwrap_or_else(|_| DEFAULT_BACKEND_VERSION.to_string()),
        }
    }
}

#[async_trait]
impl<P, C> CommandHandler<InstallOrUpgradePluginCommand>
    for InstallOrUpgradePluginCommandHandler<P, C>
where
    P: PluginRepository,
    C: CatalogPluginRepository,
{
    type Output = PluginDto;

    async fn handle(&self, command: InstallOrUpgradePluginCommand) -> Result<PluginDto, AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        let slug = command.slug.trim().to_lowercase();

        if let (Some(repo), Some(git_ref), Some(manifest_json)) = (
            command.github_repo.as_deref(),
            command.github_ref.as_deref(),
            command.manifest_json.as_deref(),
        ) {
            return self
                .install_github(
                    &command,
                    &slug,
                    repo,
                    git_ref,
                    command.github_path.as_deref(),
                    manifest_json,
                )
                .await;
        }

        let catalog = self
            .catalog
            .get_by_slug(&slug)
            .await?
            .ok_or(AppError::NotFound)?;

        let target_version = command
            .version
            .as_deref()
            .unwrap_or(catalog.current_version.as_str())
            .to_string();

        let catalog_version = self
            .catalog
            .get_version(&slug, &target_version)
            .await?
            .ok_or_else(|| {
                AppError::Validation(format!(
                    "catalog version '{target_version}' not found for '{slug}'"
                ))
            })?;

        if catalog_version.version_status == VersionStatus::Yanked && !command.force {
            return Err(AppError::Validation(format!(
                "version '{target_version}' is yanked"
            )));
        }

        if !satisfies_requirement(
            &self.backend_version,
            catalog_version.min_backend_version.as_deref(),
        )? {
            return Err(AppError::Validation(format!(
                "backend version {} is incompatible with plugin requirement",
                self.backend_version
            )));
        }

        if !satisfies_requirement(
            &self.daemon_version,
            catalog_version.min_daemon_version.as_deref(),
        )? {
            return Err(AppError::Validation(format!(
                "daemon version {} is incompatible with plugin requirement",
                self.daemon_version
            )));
        }

        let auto_update_mode = command
            .auto_update_mode
            .as_deref()
            .map(AutoUpdateMode::try_from)
            .transpose()
            .map_err(|e| AppError::Validation(e.to_string()))?
            .unwrap_or(AutoUpdateMode::Off);

        if let Some(existing) = self.plugins.get_by_slug(&slug).await? {
            if !command.force
                && existing.pinned_version == target_version
                && existing.install_status == InstallStatus::Ready
            {
                return Ok(PluginDto::from(existing));
            }

            if !command.force
                && !is_compatible_same_major(&existing.pinned_version, &target_version)?
            {
                return Err(AppError::Validation(format!(
                    "upgrade from {} to {} crosses major version; use force=true",
                    existing.pinned_version, target_version
                )));
            }

            let install_status = if is_update_available(&target_version, &catalog.current_version)?
                && auto_update_mode == AutoUpdateMode::Off
            {
                InstallStatus::UpdateAvailable
            } else {
                InstallStatus::Ready
            };

            let updated = self
                .plugins
                .update_install_state(
                    existing.uuid,
                    &target_version,
                    &catalog_version.manifest_json,
                    install_status,
                    Some(auto_update_mode),
                    None,
                    &command.actor,
                )
                .await?;

            return Ok(PluginDto::from(updated));
        }

        let plugin = Plugin::new(
            slug,
            target_version.clone(),
            catalog_version.manifest_json,
            catalog.plugin_type,
            catalog.category,
            catalog.is_signed,
            catalog.signature_status,
            InstallSource::Marketplace,
            command.actor,
            None,
        )
        .map_err(AppError::Domain)?;

        let mut plugin = plugin;
        plugin.auto_update_mode = auto_update_mode;
        plugin.install_status = InstallStatus::Ready;

        let saved = self.plugins.insert(&plugin).await?;
        Ok(PluginDto::from(saved))
    }
}

impl<P, C> InstallOrUpgradePluginCommandHandler<P, C>
where
    P: PluginRepository,
    C: CatalogPluginRepository,
{
    async fn install_github(
        &self,
        command: &InstallOrUpgradePluginCommand,
        slug: &str,
        repo: &str,
        git_ref: &str,
        path: Option<&str>,
        manifest_json: &str,
    ) -> Result<PluginDto, AppError> {
        if self.plugins.exists_by_slug(slug).await? && !command.force {
            return Err(AppError::Conflict(format!(
                "plugin '{slug}' is already installed"
            )));
        }

        if !command.accept_unsigned {
            return Err(AppError::Validation(
                "unsigned plugin: set accept_unsigned to true".into(),
            ));
        }

        let plugin_type =
            PluginType::try_from(command.plugin_type.as_deref().unwrap_or("tool").trim())
                .map_err(|e| AppError::Validation(e.to_string()))?;

        let category = command
            .category
            .as_deref()
            .unwrap_or("utility")
            .trim()
            .to_lowercase();

        let v: serde_json::Value = serde_json::from_str(manifest_json)
            .map_err(|e| AppError::Validation(format!("invalid manifest_json: {e}")))?;
        let version = v
            .get("version")
            .and_then(|x| x.as_str())
            .unwrap_or("0.0.0")
            .to_string();

        let plugin = Plugin::new(
            slug.to_string(),
            version,
            manifest_json.to_string(),
            plugin_type,
            category,
            false,
            SignatureStatus::Unsigned,
            InstallSource::Github,
            command.actor.clone(),
            Some(format!(
                "github:{repo}@{git_ref}{}",
                path.map(|p| format!(":{p}")).unwrap_or_default()
            )),
        )
        .map_err(AppError::Domain)?;

        let saved = if self.plugins.exists_by_slug(slug).await? {
            self.plugins
                .update_install_state(
                    self.plugins
                        .get_by_slug(slug)
                        .await?
                        .ok_or(AppError::NotFound)?
                        .uuid,
                    &plugin.pinned_version,
                    manifest_json,
                    InstallStatus::Ready,
                    None,
                    None,
                    &command.actor,
                )
                .await?
        } else {
            self.plugins.insert(&plugin).await?
        };

        if let Err(e) = self
            .daemon
            .install_plugin_from_github(saved.uuid, repo, git_ref, path)
            .await
        {
            tracing::warn!(plugin_uuid = ?saved.uuid, error = ?e, "daemon install failed");
        }

        Ok(PluginDto::from(saved))
    }
}
