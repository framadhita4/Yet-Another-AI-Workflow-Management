use crate::application::errors::app_error::AppError;
use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde::Serialize;

#[derive(Debug, Serialize)]
pub struct ErrorBody {
    pub error: String,
}

pub fn map_app_error(err: AppError) -> Response {
    let (status, msg) = match err {
        AppError::NotFound => (StatusCode::NOT_FOUND, "not found".to_string()),
        AppError::Unauthorized => (StatusCode::UNAUTHORIZED, "unauthorized".to_string()),
        AppError::Validation(m) => (StatusCode::BAD_REQUEST, m),
        AppError::Conflict(m) => (StatusCode::CONFLICT, m),
        AppError::Domain(e) => (StatusCode::BAD_REQUEST, e.to_string()),
        AppError::Infra(e) => {
            // Check for common infra errors like network failures to external services
            if e.downcast_ref::<reqwest::Error>().is_some() {
                tracing::error!(error = ?e, "external dependency error");
                return (
                    StatusCode::SERVICE_UNAVAILABLE,
                    Json(ErrorBody {
                        error: "external service unavailable".to_string(),
                    }),
                )
                    .into_response();
            }

            tracing::error!(error = ?e, "infrastructure error");
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                "internal error".to_string(),
            )
        }
    };
    (status, Json(ErrorBody { error: msg })).into_response()
}

/// Implement IntoResponse for AppError to convert it to a Response.
impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        map_app_error(self)
    }
}
