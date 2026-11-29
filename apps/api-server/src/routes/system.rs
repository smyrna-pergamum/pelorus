use crate::auth::Principal;
use crate::error::ApiError;
use crate::rbac::perm;
use crate::state::AppState;
use axum::Json;
use axum::extract::State;
use serde_json::{Value, json};

pub(super) async fn live() -> Json<Value> {
    Json(json!({ "status": "ok" }))
}

pub(super) async fn ready(State(s): State<AppState>) -> Result<Json<Value>, ApiError> {
    s.store.ping().await.map_err(|e| ApiError::Unavailable(e.to_string()))?;
    Ok(Json(json!({ "status": "ready" })))
}

pub(super) async fn me(p: Principal) -> Json<Value> {
    let permissions: std::collections::BTreeSet<&str> =
        p.roles.iter().flat_map(|r| r.permissions().iter().copied()).collect();
    Json(json!({
        "id": p.user_id,
        "tenant_id": p.tenant_id,
        "display_name": p.display_name,
        "roles": p.roles,
        "permissions": permissions,
    }))
}

/// Lets clients (UI) render only licensed capabilities. Informational only:
/// every protected route still enforces entitlements server-side.
pub(super) async fn modules(State(s): State<AppState>, p: Principal) -> Result<Json<Value>, ApiError> {
    p.require(perm::MODULE_READ)?;
    let lic = s.licensed();
    let modules: Vec<Value> = s
        .registry
        .start_order()
        .iter()
        .filter_map(|id| s.registry.get(id))
        .map(|m| {
            let skipped = lic.activation.skipped.get(&m.id).map(|r| format!("{r:?}"));
            json!({
                "id": m.id,
                "name": m.name,
                "version": m.version,
                "group": m.group,
                "active": lic.activation.is_active(&m.id),
                "reason": skipped,
                "capabilities": m.capabilities,
            })
        })
        .collect();
    Ok(Json(json!({
        "license": {
            "edition": lic.summary.edition,
            "customer": lic.summary.customer,
            "state": lic.summary.state,
            "valid_until": lic.summary.valid_until,
        },
        "modules": modules,
    })))
}
