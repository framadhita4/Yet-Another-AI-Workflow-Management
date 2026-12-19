use serde::Serialize;

use crate::application::features::auth::dto::user_dto::UserDto;
use crate::domain::entities::user::User;

#[derive(Debug, Clone, Serialize)]
pub struct AuthResponseDto {
    pub token: String,
    pub refresh_token: String,
    pub is_new_user: bool,
    pub user: UserDto,
}

impl AuthResponseDto {
    pub fn new(token: String, refresh_token: String, is_new_user: bool, user: User) -> Self {
        Self {
            token,
            refresh_token,
            is_new_user,
            user: UserDto::from(user),
        }
    }
}
