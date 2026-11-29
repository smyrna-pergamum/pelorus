mod audit;
mod cases;
mod system;

use crate::error::ApiError;
use crate::state::AppState;
use axum::Router;
use axum::extract::rejection::{JsonRejection, QueryRejection};
use axum::routing::get;
use chrono::{DateTime, SubsecRound, Utc};
use serde::Deserialize;
use serde_json::json;

pub fn router(state: AppState) -> Router {
    // Every installed module contributes its router; whether it may serve a
    // request is decided per request by `AppState::require_module`, so license
    // changes (upgrade, expiry) take effect without a restart.
    let api = Router::new()
        .route("/users/me", get(system::me))
        .route("/modules", get(system::modules))
        .merge(cases::router())
        .merge(audit::router());

    Router::new()
        .route("/health/live", get(system::live))
        .route("/health/ready", get(system::ready))
        .nest("/api/v1", api)
        .with_state(state)
}

/// Timestamps are stored with microsecond precision (PostgreSQL); truncate
/// up-front so in-memory and persisted values compare equal.
pub(crate) fn now() -> DateTime<Utc> {
    Utc::now().trunc_subsecs(6)
}

pub(crate) fn json_rejection(e: JsonRejection) -> ApiError {
    ApiError::Validation(json!({ "body": e.body_text() }))
}

pub(crate) fn query_rejection(e: QueryRejection) -> ApiError {
    ApiError::Validation(json!({ "query": e.body_text() }))
}

#[derive(Debug, Deserialize)]
pub(crate) struct PageParams {
    pub limit: Option<i64>,
    pub offset: Option<i64>,
}

impl PageParams {
    pub fn page(&self) -> Result<crate::store::Page, ApiError> {
        let limit = self.limit.unwrap_or(50);
        let offset = self.offset.unwrap_or(0);
        if !(1..=200).contains(&limit) {
            return Err(ApiError::Validation(json!({ "field": "limit", "reason": "must be 1..=200" })));
        }
        if offset < 0 {
            return Err(ApiError::Validation(json!({ "field": "offset", "reason": "must be >= 0" })));
        }
        Ok(crate::store::Page { limit, offset })
    }
}
