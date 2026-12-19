use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

use crate::domain::entities::user::User;

#[derive(Debug, Clone, Serialize)]
pub struct UserDto {
    pub uuid: Uuid,
    pub email: String,
    pub username: String,
    pub name: String,
    pub created_at: DateTime<Utc>,
}

impl From<User> for UserDto {
    fn from(user: User) -> Self {
        Self {
            uuid: user.uuid,
            email: user.email,
            username: user.username,
            name: user.name,
            created_at: user.audit.created_at,
        }
    }
}
