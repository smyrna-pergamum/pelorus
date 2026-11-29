//! Standard API error envelope (API-SPECIFICATION §Errors):
//! `{"error":{"code","message","request_id","details"}}`.
//! Internal causes are logged, never returned to the client.

use axum::Json;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use serde_json::{Value, json};

#[derive(Debug, thiserror::Error)]
pub enum ApiError {
    #[error("unauthorized")]
    Unauthorized,
    #[error("forbidden: missing permission {0}")]
    Forbidden(&'static str),
    #[error("module `{0}` is not active for this deployment")]
    ModuleInactive(&'static str),
    #[error("not found")]
    NotFound,
    #[error("conflict: {0}")]
    Conflict(String),
    #[error("validation failed")]
    Validation(Value),
    #[error("dependency unavailable")]
    Unavailable(String),
    #[error("internal error")]
    Internal(String),
}

impl ApiError {
    fn parts(&self) -> (StatusCode, &'static str, String, Value) {
        match self {
            Self::Unauthorized => {
                (StatusCode::UNAUTHORIZED, "UNAUTHORIZED", "Authentication required".into(), json!({}))
            }
            Self::Forbidden(p) => {
                (StatusCode::FORBIDDEN, "FORBIDDEN", "Missing permission".into(), json!({ "permission": p }))
            }
            Self::ModuleInactive(m) => (
                StatusCode::FORBIDDEN,
                "MODULE_NOT_LICENSED",
                "Module is not active for this license".into(),
                json!({ "module": m }),
            ),
            Self::NotFound => (StatusCode::NOT_FOUND, "NOT_FOUND", "Resource not found".into(), json!({})),
            Self::Conflict(m) => (StatusCode::CONFLICT, "CONFLICT", m.clone(), json!({})),
            Self::Validation(d) => {
                (StatusCode::UNPROCESSABLE_ENTITY, "VALIDATION_ERROR", "Validation failed".into(), d.clone())
            }
            Self::Unavailable(_) => {
                (StatusCode::SERVICE_UNAVAILABLE, "DEPENDENCY_UNAVAILABLE", "Dependency unavailable".into(), json!({}))
            }
            Self::Internal(_) => (StatusCode::INTERNAL_SERVER_ERROR, "INTERNAL", "Internal error".into(), json!({})),
        }
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        if let Self::Internal(cause) | Self::Unavailable(cause) = &self {
            tracing::error!(error = %cause, "request failed");
        }
        let (status, code, message, details) = self.parts();
        // request_id is injected by middleware into the x-request-id header;
        // clients correlate with that header.
        (status, Json(json!({ "error": { "code": code, "message": message, "details": details } }))).into_response()
    }
}

impl From<sqlx::Error> for ApiError {
    fn from(e: sqlx::Error) -> Self {
        match e {
            sqlx::Error::PoolTimedOut | sqlx::Error::Io(_) => Self::Unavailable(e.to_string()),
            other => Self::Internal(other.to_string()),
        }
    }
}
