use crate::application::errors::DomainError;
use chrono::{DateTime, Utc};
use uuid::Uuid;

/// Domain entity — no serde, no sqlx, no axum imports.
pub struct Product {
    pub id: i64,
    pub uuid: Uuid,
    pub name: String,
    pub price: f64,
    pub created_at: DateTime<Utc>,
    pub created_by: String,
    pub updated_at: Option<DateTime<Utc>>,
    pub updated_by: Option<String>,
    pub deleted_at: Option<DateTime<Utc>>,
    pub deleted_by: Option<String>,
}

impl Product {
    pub fn new(
        uuid: Uuid,
        name: String,
        price: f64,
        created_by: String,
    ) -> Result<Self, DomainError> {
        if name.trim().is_empty() {
            return Err(DomainError::Validation("name must not be empty".into()));
        }
        if price <= 0.0 {
            return Err(DomainError::Validation(
                "price must be greater than zero".into(),
            ));
        }
        Ok(Self {
            id: 0, // set by database after insert
            uuid,
            name,
            price,
            created_at: Utc::now(),
            created_by,
            updated_at: None,
            updated_by: None,
            deleted_at: None,
            deleted_by: None,
        })
    }

    pub fn update_details(
        &mut self,
        name: String,
        price: f64,
        updated_by: &str,
    ) -> Result<(), DomainError> {
        if name.trim().is_empty() {
            return Err(DomainError::Validation("name must not be empty".into()));
        }
        if price <= 0.0 {
            return Err(DomainError::Validation(
                "price must be greater than zero".into(),
            ));
        }
        self.name = name;
        self.price = price;
        self.updated_by = Some(updated_by.to_string());
        self.updated_at = Some(Utc::now());
        Ok(())
    }

    pub fn soft_delete(&mut self, deleted_by: &str) {
        self.deleted_by = Some(deleted_by.to_string());
        self.deleted_at = Some(Utc::now());
    }

    pub fn is_deleted(&self) -> bool {
        self.deleted_at.is_some()
    }
}
