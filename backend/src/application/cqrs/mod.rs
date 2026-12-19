use async_trait::async_trait;

use crate::application::errors::app_error::AppError;

pub trait Command: Send + 'static {}
pub trait Query: Send + 'static {}

#[async_trait]
pub trait CommandHandler<C: Command + Send> {
    type Output: Send;
    async fn handle(&self, command: C) -> Result<Self::Output, AppError>;
}

#[async_trait]
pub trait QueryHandler<Q: Query + Send> {
    type Output: Send;
    async fn handle(&self, query: Q) -> Result<Self::Output, AppError>;
}
