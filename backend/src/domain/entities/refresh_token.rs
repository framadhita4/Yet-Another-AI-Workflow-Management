use chrono::{DateTime, Utc};
use uuid::Uuid;

pub struct RefreshToken {
    pub uuid: Uuid,
    pub user_uuid: Uuid,
    pub token_hash: String,
    pub expires_at: DateTime<Utc>,
    pub revoked_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
}
