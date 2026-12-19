use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

#[derive(Debug, Serialize)]
pub struct PluginCredentialDto {
    pub uuid: Uuid,
    pub plugin_slug: String,
    pub credential_name: String,
    pub masked_value: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: Option<DateTime<Utc>>,
}

impl PluginCredentialDto {
    pub fn new(
        uuid: Uuid,
        plugin_slug: String,
        credential_name: String,
        masked_value: String,
        created_at: DateTime<Utc>,
        updated_at: Option<DateTime<Utc>>,
    ) -> Self {
        Self {
            uuid,
            plugin_slug,
            credential_name,
            masked_value,
            created_at,
            updated_at,
        }
    }
}

pub fn mask_secret(plaintext: &str) -> String {
    if plaintext.is_empty() {
        return "***".to_string();
    }
    if plaintext.len() <= 4 {
        return "*".repeat(plaintext.len());
    }
    format!("***{}", &plaintext[plaintext.len() - 4..])
}
