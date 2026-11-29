//! PostgreSQL store. Runtime-checked queries (no compile-time DB needed in CI).
//! Every transaction sets `pelorus.tenant_id`, which the RLS policies in
//! `migrations/` use as a second, database-enforced tenant boundary.

use super::{AuditRecord, Page, StoreError};
use chrono::{DateTime, Utc};
use pelorus_domain::{Case, CaseId, CaseStatus, Severity, TenantId, UserId};
use sqlx::postgres::{PgPool, PgPoolOptions, PgRow};
use sqlx::{Postgres, Row, Transaction};
use std::time::Duration;

#[derive(Clone)]
pub struct PgStore {
    pool: PgPool,
}

impl PgStore {
    pub async fn connect(url: &str) -> Result<Self, StoreError> {
        let pool =
            PgPoolOptions::new().max_connections(20).acquire_timeout(Duration::from_secs(5)).connect(url).await?;
        Ok(Self { pool })
    }

    pub async fn migrate(&self) -> Result<(), StoreError> {
        sqlx::migrate!("../../migrations")
            .run(&self.pool)
            .await
            .map_err(|e| StoreError::Corrupt(format!("migration failed: {e}")))
    }

    pub(super) async fn ping(&self) -> Result<(), StoreError> {
        sqlx::query("SELECT 1").execute(&self.pool).await?;
        Ok(())
    }

    async fn tenant_tx(&self, tenant: TenantId) -> Result<Transaction<'static, Postgres>, StoreError> {
        let mut tx = self.pool.begin().await?;
        sqlx::query("SELECT set_config('pelorus.tenant_id', $1, true)")
            .bind(tenant.to_string())
            .execute(&mut *tx)
            .await?;
        Ok(tx)
    }

    async fn ensure_tenant(tx: &mut Transaction<'static, Postgres>, tenant: TenantId) -> Result<(), StoreError> {
        // v0.1: tenants are provisioned implicitly from the authenticated principal.
        sqlx::query("INSERT INTO tenants (id, name) VALUES ($1, $2) ON CONFLICT (id) DO NOTHING")
            .bind(tenant.as_uuid())
            .bind(tenant.to_string())
            .execute(&mut **tx)
            .await?;
        Ok(())
    }

    async fn append_audit(tx: &mut Transaction<'static, Postgres>, a: &AuditRecord) -> Result<(), StoreError> {
        sqlx::query(
            "INSERT INTO audit_logs (id, tenant_id, actor, action, resource_type, resource_id, occurred_at, details) \
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        )
        .bind(a.id)
        .bind(a.tenant_id.as_uuid())
        .bind(a.actor.as_uuid())
        .bind(&a.action)
        .bind(&a.resource_type)
        .bind(&a.resource_id)
        .bind(a.occurred_at)
        .bind(&a.details)
        .execute(&mut **tx)
        .await?;
        Ok(())
    }

    pub(super) async fn insert_case(&self, c: &Case, audit: AuditRecord) -> Result<(), StoreError> {
        let mut tx = self.tenant_tx(c.tenant_id).await?;
        Self::ensure_tenant(&mut tx, c.tenant_id).await?;
        sqlx::query(
            "INSERT INTO cases (id, tenant_id, title, description, severity, status, created_by, created_at, updated_at) \
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
        )
        .bind(c.id.as_uuid())
        .bind(c.tenant_id.as_uuid())
        .bind(&c.title)
        .bind(&c.description)
        .bind(c.severity.as_str())
        .bind(c.status.as_str())
        .bind(c.created_by.as_uuid())
        .bind(c.created_at)
        .bind(c.updated_at)
        .execute(&mut *tx)
        .await?;
        Self::append_audit(&mut tx, &audit).await?;
        tx.commit().await?;
        Ok(())
    }

    pub(super) async fn update_case(
        &self,
        c: &Case,
        expected: DateTime<Utc>,
        audit: AuditRecord,
    ) -> Result<(), StoreError> {
        let mut tx = self.tenant_tx(c.tenant_id).await?;
        let res = sqlx::query(
            "UPDATE cases SET title = $3, description = $4, severity = $5, status = $6, updated_at = $7 \
             WHERE id = $1 AND tenant_id = $2 AND updated_at = $8",
        )
        .bind(c.id.as_uuid())
        .bind(c.tenant_id.as_uuid())
        .bind(&c.title)
        .bind(&c.description)
        .bind(c.severity.as_str())
        .bind(c.status.as_str())
        .bind(c.updated_at)
        .bind(expected)
        .execute(&mut *tx)
        .await?;
        if res.rows_affected() == 0 {
            let exists = sqlx::query("SELECT 1 FROM cases WHERE id = $1 AND tenant_id = $2")
                .bind(c.id.as_uuid())
                .bind(c.tenant_id.as_uuid())
                .fetch_optional(&mut *tx)
                .await?;
            return Err(if exists.is_some() { StoreError::Conflict } else { StoreError::NotFound });
        }
        Self::append_audit(&mut tx, &audit).await?;
        tx.commit().await?;
        Ok(())
    }

    pub(super) async fn get_case(&self, tenant: TenantId, id: CaseId) -> Result<Case, StoreError> {
        let mut tx = self.tenant_tx(tenant).await?;
        let row = sqlx::query(&format!("{CASE_COLUMNS} WHERE id = $1 AND tenant_id = $2"))
            .bind(id.as_uuid())
            .bind(tenant.as_uuid())
            .fetch_optional(&mut *tx)
            .await?
            .ok_or(StoreError::NotFound)?;
        tx.commit().await?;
        case_from_row(&row)
    }

    pub(super) async fn list_cases(&self, tenant: TenantId, page: Page) -> Result<(Vec<Case>, i64), StoreError> {
        let mut tx = self.tenant_tx(tenant).await?;
        let rows = sqlx::query(&format!(
            "{CASE_COLUMNS} WHERE tenant_id = $1 ORDER BY created_at DESC, id DESC LIMIT $2 OFFSET $3"
        ))
        .bind(tenant.as_uuid())
        .bind(page.limit)
        .bind(page.offset)
        .fetch_all(&mut *tx)
        .await?;
        let total: i64 = sqlx::query_scalar("SELECT count(*) FROM cases WHERE tenant_id = $1")
            .bind(tenant.as_uuid())
            .fetch_one(&mut *tx)
            .await?;
        tx.commit().await?;
        Ok((rows.iter().map(case_from_row).collect::<Result<_, _>>()?, total))
    }

    pub(super) async fn list_audit(&self, tenant: TenantId, page: Page) -> Result<(Vec<AuditRecord>, i64), StoreError> {
        let mut tx = self.tenant_tx(tenant).await?;
        let rows = sqlx::query(
            "SELECT id, tenant_id, actor, action, resource_type, resource_id, occurred_at, details \
             FROM audit_logs WHERE tenant_id = $1 ORDER BY occurred_at DESC, id DESC LIMIT $2 OFFSET $3",
        )
        .bind(tenant.as_uuid())
        .bind(page.limit)
        .bind(page.offset)
        .fetch_all(&mut *tx)
        .await?;
        let total: i64 = sqlx::query_scalar("SELECT count(*) FROM audit_logs WHERE tenant_id = $1")
            .bind(tenant.as_uuid())
            .fetch_one(&mut *tx)
            .await?;
        tx.commit().await?;
        let items = rows
            .iter()
            .map(|r| {
                Ok(AuditRecord {
                    id: r.try_get("id")?,
                    tenant_id: TenantId::from_uuid(r.try_get("tenant_id")?),
                    actor: UserId::from_uuid(r.try_get("actor")?),
                    action: r.try_get("action")?,
                    resource_type: r.try_get("resource_type")?,
                    resource_id: r.try_get("resource_id")?,
                    occurred_at: r.try_get("occurred_at")?,
                    details: r.try_get("details")?,
                })
            })
            .collect::<Result<_, sqlx::Error>>()?;
        Ok((items, total))
    }
}

const CASE_COLUMNS: &str =
    "SELECT id, tenant_id, title, description, severity, status, created_by, created_at, updated_at FROM cases";

fn case_from_row(r: &PgRow) -> Result<Case, StoreError> {
    let severity: String = r.try_get("severity")?;
    let status: String = r.try_get("status")?;
    Ok(Case {
        id: CaseId::from_uuid(r.try_get("id")?),
        tenant_id: TenantId::from_uuid(r.try_get("tenant_id")?),
        title: r.try_get("title")?,
        description: r.try_get("description")?,
        severity: Severity::parse(&severity).ok_or_else(|| StoreError::Corrupt(format!("severity `{severity}`")))?,
        status: CaseStatus::parse(&status).ok_or_else(|| StoreError::Corrupt(format!("status `{status}`")))?,
        created_by: UserId::from_uuid(r.try_get("created_by")?),
        created_at: r.try_get("created_at")?,
        updated_at: r.try_get("updated_at")?,
    })
}
