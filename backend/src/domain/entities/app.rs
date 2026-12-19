use chrono::Utc;
use uuid::Uuid;

use crate::domain::entities::audit::AuditFields;
use crate::domain::errors::domain_error::DomainError;

pub const APP_TYPE_WORKFLOW: &str = "workflow";

#[derive(Debug, Clone)]
pub struct App {
    pub uuid: Uuid,
    pub name: String,
    pub description: Option<String>,
    pub icon: Option<String>,
    pub app_type: String,
    pub audit: AuditFields,
}

impl App {
    pub fn new(
        name: String,
        description: Option<String>,
        icon: Option<String>,
        app_type: String,
        created_by: String,
    ) -> Result<Self, DomainError> {
        if name.trim().is_empty() {
            return Err(DomainError::Validation("app name must not be empty".into()));
        }

        let audit = AuditFields::new(created_by)?;

        Ok(Self {
            uuid: Uuid::new_v4(),
            name: name.trim().to_string(),
            description: description
                .map(|d| d.trim().to_string())
                .filter(|d| !d.is_empty()),
            icon: icon.map(|i| i.trim().to_string()).filter(|i| !i.is_empty()),
            app_type: app_type.trim().to_string(),
            audit,
        })
    }

    pub fn update(
        &mut self,
        name: Option<String>,
        description: Option<Option<String>>,
        icon: Option<Option<String>>,
        updated_by: &str,
    ) -> Result<(), DomainError> {
        if let Some(n) = name {
            if n.trim().is_empty() {
                return Err(DomainError::Validation("app name must not be empty".into()));
            }
            self.name = n.trim().to_string();
        }
        if let Some(desc) = description {
            self.description = desc.map(|d| d.trim().to_string()).filter(|d| !d.is_empty());
        }
        if let Some(ic) = icon {
            self.icon = ic.map(|i| i.trim().to_string()).filter(|i| !i.is_empty());
        }
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
        Ok(())
    }
}
