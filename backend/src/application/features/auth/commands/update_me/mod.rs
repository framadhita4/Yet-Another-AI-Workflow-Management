use std::sync::Arc;

use async_trait::async_trait;
use chrono::Utc;
use uuid::Uuid;
use validator::Validate;

use crate::application::cqrs::{Command, CommandHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::auth::dto::user_dto::UserDto;
use crate::application::ports::repositories::user_repository::UserRepository;

fn validate_username(username: &str) -> Result<(), validator::ValidationError> {
    let trimmed = username.trim();
    if trimmed.len() < 3 || trimmed.len() > 32 {
        return Err(validator::ValidationError::new("username_length"));
    }
    if !trimmed
        .chars()
        .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-')
    {
        return Err(validator::ValidationError::new("username_charset"));
    }
    Ok(())
}

#[derive(Debug, Clone, Validate)]
pub struct UpdateMeCommand {
    pub user_uuid: Uuid,

    #[validate(custom(function = "validate_username"))]
    pub username: String,
}

impl Command for UpdateMeCommand {}

pub struct UpdateMeCommandHandler<U>
where
    U: UserRepository,
{
    users: Arc<U>,
}

impl<U> UpdateMeCommandHandler<U>
where
    U: UserRepository,
{
    pub fn new(users: Arc<U>) -> Self {
        Self { users }
    }
}

#[async_trait]
impl<U> CommandHandler<UpdateMeCommand> for UpdateMeCommandHandler<U>
where
    U: UserRepository,
{
    type Output = UserDto;

    async fn handle(&self, command: UpdateMeCommand) -> Result<UserDto, AppError> {
        command
            .validate()
            .map_err(|e| AppError::Validation(e.to_string()))?;

        if let Some(existing) = self.users.find_by_username(&command.username).await? {
            if existing.uuid != command.user_uuid {
                return Err(AppError::Conflict("username already taken".into()));
            }
        }

        let mut user = self
            .users
            .find_by_uuid(command.user_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        if user.is_deleted() {
            return Err(AppError::NotFound);
        }

        user.username = command.username.trim().to_string();
        user.audit.updated_at = Some(Utc::now());
        user.audit.updated_by = Some(user.email.clone());
        self.users.update(&user).await?;

        Ok(UserDto::from(user))
    }
}
