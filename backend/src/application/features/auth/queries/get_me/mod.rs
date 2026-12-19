use std::sync::Arc;

use async_trait::async_trait;
use uuid::Uuid;

use crate::application::cqrs::{Query, QueryHandler};
use crate::application::errors::app_error::AppError;
use crate::application::features::auth::dto::user_dto::UserDto;
use crate::application::ports::repositories::user_repository::UserRepository;

#[derive(Debug, Clone)]
pub struct GetMeQuery {
    pub user_uuid: Uuid,
}

impl Query for GetMeQuery {}

pub struct GetMeQueryHandler<U>
where
    U: UserRepository,
{
    users: Arc<U>,
}

impl<U> GetMeQueryHandler<U>
where
    U: UserRepository,
{
    pub fn new(users: Arc<U>) -> Self {
        Self { users }
    }
}

#[async_trait]
impl<U> QueryHandler<GetMeQuery> for GetMeQueryHandler<U>
where
    U: UserRepository,
{
    type Output = UserDto;

    async fn handle(&self, query: GetMeQuery) -> Result<UserDto, AppError> {
        let user = self
            .users
            .find_by_uuid(query.user_uuid)
            .await?
            .ok_or(AppError::NotFound)?;

        if user.is_deleted() {
            return Err(AppError::NotFound);
        }

        Ok(UserDto::from(user))
    }
}
