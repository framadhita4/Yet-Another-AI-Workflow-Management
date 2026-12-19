use uuid::Uuid;

use crate::domain::entities::audit::AuditFields;
use crate::domain::errors::domain_error::DomainError;

pub struct User {
    pub uuid: Uuid,
    pub audit: AuditFields,
    pub email: String,
    pub username: String,
    pub password_hash: Option<String>,
    pub google_id: Option<String>,
    pub name: String,
}

impl User {
    pub fn new(
        uuid: Uuid,
        email: String,
        username: String,
        password_hash: Option<String>,
        google_id: Option<String>,
        name: String,
        created_by: String,
    ) -> Result<Self, DomainError> {
        let email_trimmed = email.trim();
        if email_trimmed.is_empty() {
            return Err(DomainError::Validation("email must not be empty".into()));
        }
        if !email_trimmed.contains('@') {
            return Err(DomainError::Validation("email must be valid".into()));
        }
        let username_trimmed = username.trim();
        if username_trimmed.is_empty() {
            return Err(DomainError::Validation("username must not be empty".into()));
        }
        if let Some(hash) = password_hash.as_deref() {
            if hash.trim().is_empty() {
                return Err(DomainError::Validation(
                    "password_hash must not be empty when provided".into(),
                ));
            }
        }
        if name.trim().is_empty() {
            return Err(DomainError::Validation("name must not be empty".into()));
        }
        Ok(Self {
            uuid,
            audit: AuditFields::new(created_by)?,
            email: email_trimmed.to_lowercase(),
            username: username_trimmed.to_string(),
            password_hash,
            google_id,
            name,
        })
    }

    pub fn soft_delete(&mut self, deleted_by: &str) {
        self.audit.soft_delete(deleted_by);
    }

    pub fn is_deleted(&self) -> bool {
        self.audit.is_deleted()
    }
}
