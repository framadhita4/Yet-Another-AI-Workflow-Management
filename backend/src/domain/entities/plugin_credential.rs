use chrono::{DateTime, Utc};
use uuid::Uuid;

use crate::domain::entities::audit::AuditFields;
use crate::domain::errors::domain_error::DomainError;

#[derive(Debug, Clone)]
pub struct PluginCredential {
    pub uuid: Uuid,
    pub user_uuid: Uuid,
    pub plugin_uuid: Uuid,
    pub credential_name: String,
    pub encrypted_value: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: Option<DateTime<Utc>>,
    pub deleted_at: Option<DateTime<Utc>>,
}

impl PluginCredential {
    pub fn new(
        user_uuid: Uuid,
        plugin_uuid: Uuid,
        credential_name: String,
        encrypted_value: String,
    ) -> Result<Self, DomainError> {
        if credential_name.trim().is_empty() {
            return Err(DomainError::Validation(
                "credential_name must not be empty".into(),
            ));
        }
        if encrypted_value.is_empty() {
            return Err(DomainError::Validation(
                "encrypted_value must not be empty".into(),
            ));
        }

        Ok(Self {
            uuid: Uuid::new_v4(),
            user_uuid,
            plugin_uuid,
            credential_name: credential_name.trim().to_string(),
            encrypted_value,
            created_at: Utc::now(),
            updated_at: None,
            deleted_at: None,
        })
    }

    pub fn soft_delete(&mut self) {
        self.deleted_at = Some(Utc::now());
        self.updated_at = Some(Utc::now());
    }

    pub fn is_deleted(&self) -> bool {
        self.deleted_at.is_some()
    }
}
