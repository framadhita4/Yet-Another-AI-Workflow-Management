use chrono::{DateTime, Utc};

use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone)]
pub struct AuditFields {
    pub created_at: DateTime<Utc>,
    pub created_by: String,
    pub updated_at: Option<DateTime<Utc>>,
    pub updated_by: Option<String>,
    pub deleted_at: Option<DateTime<Utc>>,
    pub deleted_by: Option<String>,
}

impl AuditFields {
    pub fn new(created_by: String) -> Result<Self, DomainError> {
        if created_by.trim().is_empty() {
            return Err(DomainError::Validation(
                "created_by must not be empty".into(),
            ));
        }

        Ok(Self {
            created_at: Utc::now(),
            created_by,
            updated_at: None,
            updated_by: None,
            deleted_at: None,
            deleted_by: None,
        })
    }

    pub fn soft_delete(&mut self, deleted_by: &str) {
        self.deleted_by = Some(deleted_by.to_string());
        self.deleted_at = Some(Utc::now());
    }

    pub fn is_deleted(&self) -> bool {
        self.deleted_at.is_some()
    }
}
