//! HTTP-level integration tests. The same scenario runs against the in-memory
//! store always, and against PostgreSQL when `PELORUS_TEST_DATABASE_URL` is set
//! (CI runs it with a postgres service container).

use axum::Router;
use axum::body::Body;
use axum::http::{Request, StatusCode};
use pelorus_api::auth::{Principal, TokenVerifier};
use pelorus_api::modules::LicenseSource;
use pelorus_api::rbac::Role;
use pelorus_api::store::{PgStore, Store};
use pelorus_api::{AppState, build_router};
use pelorus_domain::{TenantId, UserId};
use pelorus_module_runtime::Registry;
use serde_json::{Value, json};
use std::path::Path;
use tower::ServiceExt;

const COMMANDER_A: &str = "tok-commander-a";
const ANALYST_A: &str = "tok-analyst-a";
const VIEWER_A: &str = "tok-viewer-a";
const AUDITOR_A: &str = "tok-auditor-a";
const ANALYST_B: &str = "tok-analyst-b";

fn principal(tenant: TenantId, role: Role) -> Principal {
    Principal { user_id: UserId::new(), tenant_id: tenant, display_name: format!("{role:?}"), roles: vec![role] }
}

fn app(store: Store) -> Router {
    let (ta, tb) = (TenantId::new(), TenantId::new());
    let tokens = TokenVerifier::default()
        .with_token(COMMANDER_A, principal(ta, Role::IncidentCommander))
        .with_token(ANALYST_A, principal(ta, Role::DfirAnalyst))
        .with_token(VIEWER_A, principal(ta, Role::Viewer))
        .with_token(AUDITOR_A, principal(ta, Role::Auditor))
        .with_token(ANALYST_B, principal(tb, Role::DfirAnalyst));
    let registry = Registry::load_dir(&Path::new(env!("CARGO_MANIFEST_DIR")).join("../../modules")).expect("catalog");
    build_router(AppState::new(store, tokens, registry, LicenseSource::default()))
}

async fn call(app: &Router, method: &str, uri: &str, token: Option<&str>, body: Option<Value>) -> (StatusCode, Value) {
    let mut req = Request::builder().method(method).uri(uri);
    if let Some(t) = token {
        req = req.header("authorization", format!("Bearer {t}"));
    }
    let req = match body {
        Some(b) => req.header("content-type", "application/json").body(Body::from(b.to_string())),
        None => req.body(Body::empty()),
    }
    .expect("request");
    let res = app.clone().oneshot(req).await.expect("response");
    let status = res.status();
    assert!(res.headers().contains_key("x-request-id"), "every response carries a request id");
    let bytes = axum::body::to_bytes(res.into_body(), 1 << 20).await.expect("body");
    let v = if bytes.is_empty() { Value::Null } else { serde_json::from_slice(&bytes).unwrap_or(Value::Null) };
    (status, v)
}

async fn scenario(app: Router) {
    // health
    assert_eq!(call(&app, "GET", "/health/live", None, None).await.0, StatusCode::OK);
    assert_eq!(call(&app, "GET", "/health/ready", None, None).await.0, StatusCode::OK);

    // authentication
    let (s, body) = call(&app, "GET", "/api/v1/cases", None, None).await;
    assert_eq!(s, StatusCode::UNAUTHORIZED);
    assert_eq!(body["error"]["code"], "UNAUTHORIZED");
    assert_eq!(call(&app, "GET", "/api/v1/cases", Some("wrong"), None).await.0, StatusCode::UNAUTHORIZED);

    // create
    let (s, case) = call(
        &app,
        "POST",
        "/api/v1/cases",
        Some(ANALYST_A),
        Some(json!({ "title": "  Suspicious PowerShell  ", "severity": "high" })),
    )
    .await;
    assert_eq!(s, StatusCode::CREATED, "{case}");
    assert_eq!(case["title"], "Suspicious PowerShell");
    assert_eq!(case["status"], "new");
    let id = case["id"].as_str().expect("id").to_string();

    // validation
    let (s, e) =
        call(&app, "POST", "/api/v1/cases", Some(ANALYST_A), Some(json!({ "title": " ", "severity": "high" }))).await;
    assert_eq!(s, StatusCode::UNPROCESSABLE_ENTITY);
    assert_eq!(e["error"]["code"], "VALIDATION_ERROR");
    let (s, _) =
        call(&app, "POST", "/api/v1/cases", Some(ANALYST_A), Some(json!({ "title": "x", "severity": "apocalyptic" })))
            .await;
    assert_eq!(s, StatusCode::UNPROCESSABLE_ENTITY);
    let (s, _) = call(
        &app,
        "POST",
        "/api/v1/cases",
        Some(ANALYST_A),
        Some(json!({ "title": "x", "severity": "low", "tenant_id": "x" })),
    )
    .await;
    assert_eq!(s, StatusCode::UNPROCESSABLE_ENTITY, "unknown fields (e.g. tenant_id smuggling) are rejected");
    let (s, _) = call(&app, "GET", "/api/v1/cases?limit=1000", Some(ANALYST_A), None).await;
    assert_eq!(s, StatusCode::UNPROCESSABLE_ENTITY);

    // RBAC
    let (s, e) =
        call(&app, "POST", "/api/v1/cases", Some(VIEWER_A), Some(json!({ "title": "x", "severity": "low" }))).await;
    assert_eq!(s, StatusCode::FORBIDDEN);
    assert_eq!(e["error"]["details"]["permission"], "case.create");
    assert_eq!(call(&app, "GET", &format!("/api/v1/cases/{id}"), Some(VIEWER_A), None).await.0, StatusCode::OK);

    // tenant isolation: tenant B cannot see, list or modify tenant A's case
    assert_eq!(call(&app, "GET", &format!("/api/v1/cases/{id}"), Some(ANALYST_B), None).await.0, StatusCode::NOT_FOUND);
    let (_, list_b) = call(&app, "GET", "/api/v1/cases", Some(ANALYST_B), None).await;
    assert_eq!(list_b["meta"]["total"], 0);
    let (s, _) =
        call(&app, "PATCH", &format!("/api/v1/cases/{id}"), Some(ANALYST_B), Some(json!({ "severity": "low" }))).await;
    assert_eq!(s, StatusCode::NOT_FOUND);
    let (_, list_a) = call(&app, "GET", "/api/v1/cases", Some(ANALYST_A), None).await;
    assert_eq!(list_a["meta"]["total"], 1);

    // update + lifecycle
    let (s, upd) =
        call(&app, "PATCH", &format!("/api/v1/cases/{id}"), Some(ANALYST_A), Some(json!({ "severity": "critical" })))
            .await;
    assert_eq!(s, StatusCode::OK, "{upd}");
    assert_eq!(upd["severity"], "critical");
    let (s, _) = call(
        &app,
        "POST",
        &format!("/api/v1/cases/{id}/transition"),
        Some(ANALYST_A),
        Some(json!({ "status": "recovery" })),
    )
    .await;
    assert_eq!(s, StatusCode::CONFLICT, "skipping lifecycle states is rejected");
    let (s, t) = call(
        &app,
        "POST",
        &format!("/api/v1/cases/{id}/transition"),
        Some(ANALYST_A),
        Some(json!({ "status": "open" })),
    )
    .await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(t["status"], "open");

    // closing needs case.close
    assert_eq!(
        call(&app, "POST", &format!("/api/v1/cases/{id}/close"), Some(ANALYST_A), None).await.0,
        StatusCode::FORBIDDEN
    );
    let (s, closed) = call(&app, "POST", &format!("/api/v1/cases/{id}/close"), Some(COMMANDER_A), None).await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(closed["status"], "closed");
    let (s, _) =
        call(&app, "PATCH", &format!("/api/v1/cases/{id}"), Some(ANALYST_A), Some(json!({ "title": "x" }))).await;
    assert_eq!(s, StatusCode::CONFLICT, "closed cases are read-only");
    let (s, _) = call(
        &app,
        "POST",
        &format!("/api/v1/cases/{id}/transition"),
        Some(ANALYST_A),
        Some(json!({ "status": "open" })),
    )
    .await;
    assert_eq!(s, StatusCode::FORBIDDEN, "re-opening a closed case needs case.close");

    // malformed id behaves like unknown id
    assert_eq!(call(&app, "GET", "/api/v1/cases/not-a-uuid", Some(ANALYST_A), None).await.0, StatusCode::NOT_FOUND);

    // audit trail
    assert_eq!(call(&app, "GET", "/api/v1/audit-logs", Some(ANALYST_A), None).await.0, StatusCode::FORBIDDEN);
    let (s, audit) = call(&app, "GET", "/api/v1/audit-logs", Some(AUDITOR_A), None).await;
    assert_eq!(s, StatusCode::OK);
    let actions: Vec<&str> =
        audit["data"].as_array().expect("array").iter().filter_map(|a| a["action"].as_str()).collect();
    assert_eq!(actions, ["case.status_changed", "case.status_changed", "case.updated", "case.created"]);
    let (_, audit_b) = call(&app, "GET", "/api/v1/audit-logs", Some(ANALYST_B), None).await;
    assert!(audit_b["error"].is_object(), "tenant B analyst has no audit permission");

    // module catalog (unlicensed = CORE edition)
    let (s, m) = call(&app, "GET", "/api/v1/modules", Some(ANALYST_A), None).await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(m["license"]["edition"], "core");
    let mods = m["modules"].as_array().expect("modules");
    let active = |id: &str| mods.iter().find(|x| x["id"] == id).map(|x| x["active"].clone());
    assert_eq!(active("case_management"), Some(json!(true)));
    assert_eq!(active("memory_forensics"), Some(json!(false)));

    let (s, me) = call(&app, "GET", "/api/v1/users/me", Some(VIEWER_A), None).await;
    assert_eq!(s, StatusCode::OK);
    assert_eq!(me["permissions"], json!(["case.read"]));
}

#[tokio::test]
async fn api_scenario_in_memory() {
    scenario(app(Store::memory())).await;
}

#[tokio::test]
async fn api_scenario_postgres() {
    let Ok(url) = std::env::var("PELORUS_TEST_DATABASE_URL") else {
        eprintln!("PELORUS_TEST_DATABASE_URL not set — skipping PostgreSQL scenario");
        return;
    };
    // Migrate as the owner, then run the whole API scenario as the restricted
    // runtime role — proving its grants are sufficient and nothing more.
    let owner = PgStore::connect(&url).await.expect("connect");
    owner.migrate().await.expect("migrate");
    let app_url = enable_app_role(&url).await;
    let pg = PgStore::connect(&app_url).await.expect("connect as pelorus_app");
    scenario(app(Store::Postgres(pg))).await;
    database_level_controls_hold(&app_url).await;
}

async fn enable_app_role(owner_url: &str) -> String {
    use sqlx::Connection;
    let mut c = sqlx::PgConnection::connect(owner_url).await.expect("connect");
    sqlx::query("ALTER ROLE pelorus_app LOGIN PASSWORD 'pelorus_app_test'").execute(&mut c).await.expect("alter role");
    // postgres://user:pass@host/db  →  postgres://pelorus_app:pelorus_app_test@host/db
    let rest = owner_url.split_once('@').map(|(_, r)| r).expect("url with credentials");
    format!("postgres://pelorus_app:pelorus_app_test@{rest}")
}

/// Defence in depth, verified as the runtime role: RLS hides foreign rows
/// even without a tenant filter; audit and evidence cannot be changed;
/// the role cannot switch the protections off.
async fn database_level_controls_hold(app_url: &str) {
    use sqlx::Connection;
    let mut c = sqlx::PgConnection::connect(app_url).await.expect("connect");

    let visible: i64 = sqlx::query_scalar("SELECT count(*) FROM cases").fetch_one(&mut c).await.expect("count");
    assert_eq!(visible, 0, "RLS hides every row when no tenant context is set");

    let mut tx = c.begin().await.expect("tx");
    sqlx::query("SELECT set_config('pelorus.tenant_id', $1, true)")
        .bind(uuid::Uuid::now_v7().to_string())
        .execute(&mut *tx)
        .await
        .expect("set tenant");
    let visible: i64 = sqlx::query_scalar("SELECT count(*) FROM cases").fetch_one(&mut *tx).await.expect("count");
    assert_eq!(visible, 0, "RLS hides rows of other tenants");
    tx.rollback().await.expect("rollback");

    for (stmt, why) in [
        ("UPDATE audit_logs SET action = 'tampered'", "audit is append-only"),
        ("DELETE FROM audit_logs", "audit rows cannot be deleted"),
        ("TRUNCATE audit_logs", "audit cannot be truncated"),
        ("UPDATE evidence SET sha256 = repeat('0', 64)", "evidence is immutable"),
        ("ALTER TABLE audit_logs DISABLE TRIGGER ALL", "runtime role cannot disable triggers"),
        ("DROP POLICY cases_tenant_isolation ON cases", "runtime role cannot drop RLS policies"),
        ("ALTER TABLE cases NO FORCE ROW LEVEL SECURITY", "runtime role cannot relax RLS"),
    ] {
        assert!(sqlx::query(stmt).execute(&mut c).await.is_err(), "{why}");
    }
}
