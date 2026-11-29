//! Audit module routes (CORE-07). Read-only by design — there is no write API.

use super::{PageParams, query_rejection};
use crate::auth::Principal;
use crate::error::ApiError;
use crate::rbac::perm;
use crate::state::AppState;
use axum::extract::rejection::QueryRejection;
use axum::extract::{Query, State};
use axum::routing::get;
use axum::{Json, Router};
use serde_json::{Value, json};

pub(super) fn router() -> Router<AppState> {
    Router::new().route("/audit-logs", get(list))
}

async fn list(
    State(s): State<AppState>,
    p: Principal,
    q: Result<Query<PageParams>, QueryRejection>,
) -> Result<Json<Value>, ApiError> {
    s.require_module("audit")?;
    p.require(perm::AUDIT_READ)?;
    let page = q.map_err(query_rejection)?.page()?;
    let (items, total) = s.store.list_audit(p.tenant_id, page).await?;
    Ok(Json(json!({ "data": items, "meta": { "total": total, "limit": page.limit, "offset": page.offset } })))
}
