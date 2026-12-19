use chrono::Utc;
use uuid::Uuid;

use crate::domain::entities::audit::AuditFields;
use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone)]
pub struct KnowledgeCollection {
    pub uuid: Uuid,
    pub name: String,
    pub description: Option<String>,
    pub rag_config: String,
    pub audit: AuditFields,
}

impl KnowledgeCollection {
    pub fn new(
        name: String,
        description: Option<String>,
        rag_config: String,
        created_by: String,
    ) -> Result<Self, DomainError> {
        if name.trim().is_empty() {
            return Err(DomainError::Validation(
                "collection name must not be empty".into(),
            ));
        }

        let audit = AuditFields::new(created_by)?;

        Ok(Self {
            uuid: Uuid::new_v4(),
            name: name.trim().to_string(),
            description: description
                .map(|d| d.trim().to_string())
                .filter(|d| !d.is_empty()),
            rag_config,
            audit,
        })
    }

    pub fn update(
        &mut self,
        name: Option<String>,
        description: Option<Option<String>>,
        rag_config: Option<String>,
        updated_by: &str,
    ) -> Result<(), DomainError> {
        if let Some(n) = name {
            if n.trim().is_empty() {
                return Err(DomainError::Validation(
                    "collection name must not be empty".into(),
                ));
            }
            self.name = n.trim().to_string();
        }
        if let Some(desc) = description {
            self.description = desc.map(|d| d.trim().to_string()).filter(|d| !d.is_empty());
        }
        if let Some(config) = rag_config {
            self.rag_config = config;
        }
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
