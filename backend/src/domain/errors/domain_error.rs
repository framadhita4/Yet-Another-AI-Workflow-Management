use thiserror::Error;

#[derive(Debug, Error, Clone)]
pub enum DomainError {
    #[error("validation error: {0}")]
    Validation(String),
}
