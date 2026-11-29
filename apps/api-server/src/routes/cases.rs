//! Case Management module routes (CORE-03).

use super::{PageParams, json_rejection, now, query_rejection};
use crate::auth::Principal;
use crate::error::ApiError;
use crate::rbac::perm;
use crate::state::AppState;
use crate::store::AuditRecord;
use axum::extract::rejection::{JsonRejection, QueryRejection};
use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::routing::{get, post};
use axum::{Json, Router};
use pelorus_domain::{Case, CaseId, CaseStatus, NewCase, Severity};
use serde::Deserialize;
use serde_json::{Value, json};

const MODULE: &str = "case_management";
const MAX_TITLE: usize = 300;
const MAX_DESCRIPTION: usize = 20_000;

pub(super) fn router() -> Router<AppState> {
    Router::new()
        .route("/cases", get(list).post(create))
        .route("/cases/{id}", get(fetch).patch(update))
        .route("/cases/{id}/transition", post(transition))
        .route("/cases/{id}/close", post(close))
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct CreateCase {
    title: String,
    description: Option<String>,
    severity: Severity,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct UpdateCase {
    title: Option<String>,
    description: Option<String>,
    severity: Option<Severity>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct TransitionCase {
    status: CaseStatus,
}

fn invalid(field: &str, reason: &str) -> ApiError {
    ApiError::Validation(json!({ "field": field, "reason": reason }))
}

fn validate_title(t: &str) -> Result<String, ApiError> {
    let t = t.trim();
    if t.is_empty() {
        return Err(invalid("title", "must not be empty"));
    }
    if t.chars().count() > MAX_TITLE {
        return Err(invalid("title", "must be at most 300 characters"));
    }
    Ok(t.to_string())
}

fn validate_description(d: Option<String>) -> Result<Option<String>, ApiError> {
    match d {
        Some(d) if d.chars().count() > MAX_DESCRIPTION => {
            Err(invalid("description", "must be at most 20000 characters"))
        }
        Some(d) if d.trim().is_empty() => Ok(None),
        other => Ok(other),
    }
}

fn parse_id(raw: &str) -> Result<CaseId, ApiError> {
    // Malformed ids are indistinguishable from unknown ones.
    raw.parse().map_err(|_| ApiError::NotFound)
}

async fn list(
    State(s): State<AppState>,
    p: Principal,
    q: Result<Query<PageParams>, QueryRejection>,
) -> Result<Json<Value>, ApiError> {
    s.require_module(MODULE)?;
    p.require(perm::CASE_READ)?;
    let page = q.map_err(query_rejection)?.page()?;
    let (items, total) = s.store.list_cases(p.tenant_id, page).await?;
    Ok(Json(json!({ "data": items, "meta": { "total": total, "limit": page.limit, "offset": page.offset } })))
}

async fn create(
    State(s): State<AppState>,
    p: Principal,
    body: Result<Json<CreateCase>, JsonRejection>,
) -> Result<(StatusCode, Json<Case>), ApiError> {
    s.require_module(MODULE)?;
    p.require(perm::CASE_CREATE)?;
    let Json(b) = body.map_err(json_rejection)?;
    let input = NewCase {
        title: validate_title(&b.title)?,
        description: validate_description(b.description)?,
        severity: b.severity,
    };
    let case = Case::open(p.tenant_id, p.user_id, input, now());
    let audit = AuditRecord::new(
        p.tenant_id,
        p.user_id,
        "case.created",
        "case",
        case.id.to_string(),
        json!({ "severity": case.severity, "title": case.title }),
    );
    s.store.insert_case(&case, audit).await?;
    Ok((StatusCode::CREATED, Json(case)))
}

async fn fetch(State(s): State<AppState>, p: Principal, Path(id): Path<String>) -> Result<Json<Case>, ApiError> {
    s.require_module(MODULE)?;
    p.require(perm::CASE_READ)?;
    Ok(Json(s.store.get_case(p.tenant_id, parse_id(&id)?).await?))
}

async fn update(
    State(s): State<AppState>,
    p: Principal,
    Path(id): Path<String>,
    body: Result<Json<UpdateCase>, JsonRejection>,
) -> Result<Json<Case>, ApiError> {
    s.require_module(MODULE)?;
    p.require(perm::CASE_UPDATE)?;
    let Json(b) = body.map_err(json_rejection)?;
    let current = s.store.get_case(p.tenant_id, parse_id(&id)?).await?;
    if current.status == CaseStatus::Closed {
        return Err(ApiError::Conflict("closed cases are read-only; re-open first".into()));
    }
    let title = match b.title {
        Some(t) => validate_title(&t)?,
        None => current.title.clone(),
    };
    let description = match b.description {
        Some(d) => validate_description(Some(d))?,
        None => current.description.clone(),
    };
    let ts = now();
    let next = Case {
        title,
        description,
        updated_at: ts,
        ..current.with_severity(b.severity.unwrap_or(current.severity), ts)
    };
    let audit = AuditRecord::new(
        p.tenant_id,
        p.user_id,
        "case.updated",
        "case",
        next.id.to_string(),
        json!({ "severity": { "from": current.severity, "to": next.severity }, "title_changed": next.title != current.title }),
    );
    s.store.update_case(&next, current.updated_at, audit).await?;
    Ok(Json(next))
}

async fn apply_transition(s: &AppState, p: &Principal, id: &str, to: CaseStatus) -> Result<Json<Case>, ApiError> {
    s.require_module(MODULE)?;
    p.require(perm::CASE_UPDATE)?;
    let current = s.store.get_case(p.tenant_id, parse_id(id)?).await?;
    // Closing and re-opening are both privileged: otherwise an analyst could
    // re-open a closed (read-only) case and edit it.
    if to == CaseStatus::Closed || current.status == CaseStatus::Closed {
        p.require(perm::CASE_CLOSE)?;
    }
    let next = current.transition(to, now()).map_err(|e| ApiError::Conflict(e.to_string()))?;
    let audit = AuditRecord::new(
        p.tenant_id,
        p.user_id,
        "case.status_changed",
        "case",
        next.id.to_string(),
        json!({ "from": current.status, "to": next.status }),
    );
    s.store.update_case(&next, current.updated_at, audit).await?;
    Ok(Json(next))
}

async fn transition(
    State(s): State<AppState>,
    p: Principal,
    Path(id): Path<String>,
    body: Result<Json<TransitionCase>, JsonRejection>,
) -> Result<Json<Case>, ApiError> {
    let Json(b) = body.map_err(json_rejection)?;
    apply_transition(&s, &p, &id, b.status).await
}

async fn close(State(s): State<AppState>, p: Principal, Path(id): Path<String>) -> Result<Json<Case>, ApiError> {
    apply_transition(&s, &p, &id, CaseStatus::Closed).await
}
