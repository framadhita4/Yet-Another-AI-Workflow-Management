use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::domain::entities::audit::AuditFields;
use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone, PartialEq)]
pub enum PluginType {
    Tool,
    ModelProvider,
    Extension,
    Endpoint,
}

impl PluginType {
    pub fn as_str(&self) -> &'static str {
        match self {
            PluginType::Tool => "tool",
            PluginType::ModelProvider => "model_provider",
            PluginType::Extension => "extension",
            PluginType::Endpoint => "endpoint",
        }
    }
}

impl TryFrom<&str> for PluginType {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "tool" => Ok(PluginType::Tool),
            "model_provider" => Ok(PluginType::ModelProvider),
            "extension" => Ok(PluginType::Extension),
            "endpoint" => Ok(PluginType::Endpoint),
            other => Err(DomainError::Validation(format!(
                "unknown plugin type: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum SignatureStatus {
    Verified,
    Unsigned,
    Invalid,
}

impl SignatureStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            SignatureStatus::Verified => "verified",
            SignatureStatus::Unsigned => "unsigned",
            SignatureStatus::Invalid => "invalid",
        }
    }
}

impl TryFrom<&str> for SignatureStatus {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "verified" => Ok(SignatureStatus::Verified),
            "unsigned" => Ok(SignatureStatus::Unsigned),
            "invalid" => Ok(SignatureStatus::Invalid),
            other => Err(DomainError::Validation(format!(
                "unknown signature status: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum AutoUpdateMode {
    Off,
    Compatible,
}

impl AutoUpdateMode {
    pub fn as_str(&self) -> &'static str {
        match self {
            AutoUpdateMode::Off => "off",
            AutoUpdateMode::Compatible => "compatible",
        }
    }
}

impl TryFrom<&str> for AutoUpdateMode {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "off" => Ok(AutoUpdateMode::Off),
            "compatible" => Ok(AutoUpdateMode::Compatible),
            other => Err(DomainError::Validation(format!(
                "unknown auto_update_mode: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum InstallStatus {
    Ready,
    Installing,
    Incompatible,
    Failed,
    UpdateAvailable,
}

impl InstallStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            InstallStatus::Ready => "ready",
            InstallStatus::Installing => "installing",
            InstallStatus::Incompatible => "incompatible",
            InstallStatus::Failed => "failed",
            InstallStatus::UpdateAvailable => "update_available",
        }
    }
}

impl TryFrom<&str> for InstallStatus {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "ready" => Ok(InstallStatus::Ready),
            "installing" => Ok(InstallStatus::Installing),
            "incompatible" => Ok(InstallStatus::Incompatible),
            "failed" => Ok(InstallStatus::Failed),
            "update_available" => Ok(InstallStatus::UpdateAvailable),
            other => Err(DomainError::Validation(format!(
                "unknown install_status: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub enum InstallSource {
    Marketplace,
    Github,
    Local,
    Builtin,
}

impl InstallSource {
    pub fn as_str(&self) -> &'static str {
        match self {
            InstallSource::Marketplace => "marketplace",
            InstallSource::Github => "github",
            InstallSource::Local => "local",
            InstallSource::Builtin => "builtin",
        }
    }
}

impl TryFrom<&str> for InstallSource {
    type Error = DomainError;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "marketplace" => Ok(InstallSource::Marketplace),
            "github" => Ok(InstallSource::Github),
            "local" => Ok(InstallSource::Local),
            "builtin" => Ok(InstallSource::Builtin),
            other => Err(DomainError::Validation(format!(
                "unknown install source: {other}"
            ))),
        }
    }
}

#[derive(Debug, Clone)]
pub struct Plugin {
    pub uuid: Uuid,
    pub slug: String,
    /// Legacy field; kept in sync with `pinned_version`.
    pub version: String,
    pub pinned_version: String,
    pub manifest_json: String,
    pub plugin_type: PluginType,
    pub category: String,
    pub is_signed: bool,
    pub signature_status: SignatureStatus,
    pub is_enabled: bool,
    pub install_source: InstallSource,
    pub auto_update_mode: AutoUpdateMode,
    pub install_status: InstallStatus,
    pub installed_by: String,
    pub package_path: Option<String>,
    pub installed_at: DateTime<Utc>,
    pub last_checked_at: Option<DateTime<Utc>>,
    pub last_error: Option<String>,
    pub audit: AuditFields,
}

impl Plugin {
    pub fn new(
        slug: String,
        version: String,
        manifest_json: String,
        plugin_type: PluginType,
        category: String,
        is_signed: bool,
        signature_status: SignatureStatus,
        install_source: InstallSource,
        installed_by: String,
        package_path: Option<String>,
    ) -> Result<Self, DomainError> {
        if slug.trim().is_empty() {
            return Err(DomainError::Validation(
                "plugin slug must not be empty".into(),
            ));
        }
        if version.trim().is_empty() {
            return Err(DomainError::Validation(
                "plugin version must not be empty".into(),
            ));
        }
        if category.trim().is_empty() {
            return Err(DomainError::Validation(
                "plugin category must not be empty".into(),
            ));
        }
        if installed_by.trim().is_empty() {
            return Err(DomainError::Validation(
                "installed_by must not be empty".into(),
            ));
        }

        let audit = AuditFields::new(installed_by.clone())?;

        let version = version.trim().to_string();

        Ok(Self {
            uuid: Uuid::new_v4(),
            slug: slug.trim().to_lowercase(),
            pinned_version: version.clone(),
            version,
            manifest_json,
            plugin_type,
            category: category.trim().to_lowercase(),
            is_signed,
            signature_status,
            is_enabled: true,
            install_source,
            auto_update_mode: AutoUpdateMode::Off,
            install_status: InstallStatus::Ready,
            installed_by,
            package_path,
            installed_at: Utc::now(),
            last_checked_at: None,
            last_error: None,
            audit,
        })
    }

    pub fn set_pinned_version(&mut self, version: String, updated_by: &str) {
        self.pinned_version = version.clone();
        self.version = version;
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
    }

    pub fn set_install_status(&mut self, status: InstallStatus, updated_by: &str) {
        self.install_status = status;
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
    }

    pub fn set_auto_update_mode(&mut self, mode: AutoUpdateMode, updated_by: &str) {
        self.auto_update_mode = mode;
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
    }

    pub fn soft_delete(&mut self, deleted_by: &str) {
        self.audit.soft_delete(deleted_by);
    }

    pub fn enable(&mut self, updated_by: &str) {
        self.is_enabled = true;
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
    }

    pub fn disable(&mut self, updated_by: &str) {
        self.is_enabled = false;
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
    }

    pub fn is_deleted(&self) -> bool {
        self.audit.is_deleted()
    }

    pub fn is_safe_to_run(&self) -> bool {
        matches!(self.signature_status, SignatureStatus::Verified)
    }
}
