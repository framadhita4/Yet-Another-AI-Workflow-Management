use chrono::Utc;
use uuid::Uuid;

use crate::domain::entities::audit::AuditFields;
use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone)]
pub struct AppWorkflow {
    pub uuid: Uuid,
    pub app_uuid: Uuid,
    pub name: String,
    pub description: Option<String>,
    pub icon: Option<String>,
    pub version: i32,
    pub nodes: String,
    pub edges: String,
    pub audit: AuditFields,
}

impl AppWorkflow {
    pub fn new(
        app_uuid: Uuid,
        name: String,
        description: Option<String>,
        icon: Option<String>,
        nodes: String,
        edges: String,
        created_by: String,
    ) -> Result<Self, DomainError> {
        if name.trim().is_empty() {
            return Err(DomainError::Validation(
                "workflow name must not be empty".into(),
            ));
        }

        let audit = AuditFields::new(created_by)?;

        Ok(Self {
            uuid: Uuid::new_v4(),
            app_uuid,
            name: name.trim().to_string(),
            description: description
                .map(|d| d.trim().to_string())
                .filter(|d| !d.is_empty()),
            icon: icon.map(|i| i.trim().to_string()).filter(|i| !i.is_empty()),
            version: 1,
            nodes,
            edges,
            audit,
        })
    }

    pub fn update(
        &mut self,
        name: Option<String>,
        description: Option<Option<String>>,
        icon: Option<Option<String>>,
        nodes: Option<String>,
        edges: Option<String>,
        updated_by: &str,
    ) -> Result<(), DomainError> {
        if let Some(n) = name {
            if n.trim().is_empty() {
                return Err(DomainError::Validation(
                    "workflow name must not be empty".into(),
                ));
            }
            self.name = n.trim().to_string();
        }
        if let Some(desc) = description {
            self.description = desc.map(|d| d.trim().to_string()).filter(|d| !d.is_empty());
        }
        if let Some(ic) = icon {
            self.icon = ic.map(|i| i.trim().to_string()).filter(|i| !i.is_empty());
        }
        if let Some(n) = nodes {
            self.nodes = n;
        }
        if let Some(e) = edges {
            self.edges = e;
        }
        self.version += 1;
        self.audit.updated_at = Some(Utc::now());
        self.audit.updated_by = Some(updated_by.to_string());
        Ok(())
    }

    pub fn soft_delete(&mut self, deleted_by: &str) {
        self.audit.soft_delete(deleted_by);
    }

    pub fn is_deleted(&self) -> bool {
        self.audit.is_deleted()
    }
}
