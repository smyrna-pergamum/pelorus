//! Persistence for the case-management and audit modules.
//!
//! Enum dispatch (no `dyn`): `Memory` for tests and local demos, `Postgres`
//! for every real deployment. Every query is tenant-scoped; a case of another
//! tenant is indistinguishable from a missing one (404, no existence oracle).
//! Case changes and their audit record are written atomically.

mod memory;
mod postgres;

pub use memory::MemoryStore;
pub use postgres::PgStore;

use chrono::{DateTime, Utc};
use pelorus_domain::{Case, CaseId, TenantId, UserId};
use serde::Serialize;
use serde_json::Value;
use std::sync::Arc;
use uuid::Uuid;

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct AuditRecord {
    pub id: Uuid,
    pub tenant_id: TenantId,
    pub actor: UserId,
    pub action: String,
    pub resource_type: String,
    pub resource_id: String,
    pub occurred_at: DateTime<Utc>,
    pub details: Value,
}

impl AuditRecord {
    pub fn new(
        tenant_id: TenantId,
        actor: UserId,
        action: &str,
        resource_type: &str,
        resource_id: String,
        details: Value,
    ) -> Self {
        Self {
            id: Uuid::now_v7(),
            tenant_id,
            actor,
            action: action.into(),
            resource_type: resource_type.into(),
            resource_id,
            occurred_at: Utc::now(),
            details,
        }
    }
}

#[derive(Debug, thiserror::Error)]
pub enum StoreError {
    #[error("not found")]
    NotFound,
    #[error("concurrent modification")]
    Conflict,
    #[error(transparent)]
    Db(#[from] sqlx::Error),
    #[error("corrupt row: {0}")]
    Corrupt(String),
}

impl From<StoreError> for crate::error::ApiError {
    fn from(e: StoreError) -> Self {
        match e {
            StoreError::NotFound => Self::NotFound,
            StoreError::Conflict => Self::Conflict("resource was modified concurrently; reload and retry".into()),
            StoreError::Db(e) => e.into(),
            StoreError::Corrupt(m) => Self::Internal(m),
        }
    }
}

#[derive(Debug, Clone, Copy)]
pub struct Page {
    pub limit: i64,
    pub offset: i64,
}

#[derive(Clone)]
pub enum Store {
    Memory(Arc<MemoryStore>),
    Postgres(PgStore),
}

impl Store {
    pub fn memory() -> Self {
        Self::Memory(Arc::new(MemoryStore::default()))
    }

    pub async fn ping(&self) -> Result<(), StoreError> {
        match self {
            Self::Memory(_) => Ok(()),
            Self::Postgres(s) => s.ping().await,
        }
    }

    pub async fn insert_case(&self, case: &Case, audit: AuditRecord) -> Result<(), StoreError> {
        match self {
            Self::Memory(s) => s.insert_case(case, audit),
            Self::Postgres(s) => s.insert_case(case, audit).await,
        }
    }

    /// Optimistic concurrency: succeeds only if the stored row still has
    /// `expected_updated_at`.
    pub async fn update_case(
        &self,
        case: &Case,
        expected_updated_at: DateTime<Utc>,
        audit: AuditRecord,
    ) -> Result<(), StoreError> {
        match self {
            Self::Memory(s) => s.update_case(case, expected_updated_at, audit),
            Self::Postgres(s) => s.update_case(case, expected_updated_at, audit).await,
        }
    }

    pub async fn get_case(&self, tenant: TenantId, id: CaseId) -> Result<Case, StoreError> {
        match self {
            Self::Memory(s) => s.get_case(tenant, id),
            Self::Postgres(s) => s.get_case(tenant, id).await,
        }
    }

    pub async fn list_cases(&self, tenant: TenantId, page: Page) -> Result<(Vec<Case>, i64), StoreError> {
        match self {
            Self::Memory(s) => s.list_cases(tenant, page),
            Self::Postgres(s) => s.list_cases(tenant, page).await,
        }
    }

    pub async fn list_audit(&self, tenant: TenantId, page: Page) -> Result<(Vec<AuditRecord>, i64), StoreError> {
        match self {
            Self::Memory(s) => s.list_audit(tenant, page),
            Self::Postgres(s) => s.list_audit(tenant, page).await,
        }
    }
}
