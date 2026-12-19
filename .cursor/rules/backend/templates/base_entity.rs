use chrono::{DateTime, Utc};
use uuid::Uuid;

/// Base fields every main domain entity must include.
/// Copy these fields into your entity struct — Rust does not have class inheritance.
pub struct BaseEntityFields {
    pub id: i64,
    pub uuid: Uuid,
    pub created_at: DateTime<Utc>,
    pub created_by: String,
    pub updated_at: Option<DateTime<Utc>>,
    pub updated_by: Option<String>,
    pub deleted_at: Option<DateTime<Utc>>,
    pub deleted_by: Option<String>,
}

/// Mixin methods — implement these directly on your entity struct.
impl YourEntity {
    pub fn update_audit(&mut self, updated_by: &str) {
        assert!(!updated_by.is_empty(), "updated_by must not be empty");
        self.updated_by = Some(updated_by.to_string());
        self.updated_at = Some(Utc::now());
    }

    pub fn soft_delete(&mut self, deleted_by: &str) {
        assert!(!deleted_by.is_empty(), "deleted_by must not be empty");
        self.deleted_by = Some(deleted_by.to_string());
        self.deleted_at = Some(Utc::now());
    }

    pub fn is_deleted(&self) -> bool {
        self.deleted_at.is_some()
    }
}
