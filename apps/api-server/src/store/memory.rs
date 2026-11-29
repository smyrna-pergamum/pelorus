use super::{AuditRecord, Page, StoreError};
use chrono::{DateTime, Utc};
use pelorus_domain::{Case, CaseId, TenantId};
use std::collections::BTreeMap;
use std::sync::RwLock;

#[derive(Debug, Default)]
struct Inner {
    cases: BTreeMap<CaseId, Case>,
    audit: Vec<AuditRecord>,
}

/// In-memory store. Single lock ⇒ case write + audit append are atomic.
#[derive(Debug, Default)]
pub struct MemoryStore {
    inner: RwLock<Inner>,
}

fn poisoned<T>(_: T) -> StoreError {
    StoreError::Corrupt("memory store lock poisoned".into())
}

impl MemoryStore {
    pub(super) fn insert_case(&self, case: &Case, audit: AuditRecord) -> Result<(), StoreError> {
        let mut g = self.inner.write().map_err(poisoned)?;
        if g.cases.contains_key(&case.id) {
            return Err(StoreError::Conflict);
        }
        g.cases.insert(case.id, case.clone());
        g.audit.push(audit);
        Ok(())
    }

    pub(super) fn update_case(
        &self,
        case: &Case,
        expected: DateTime<Utc>,
        audit: AuditRecord,
    ) -> Result<(), StoreError> {
        let mut g = self.inner.write().map_err(poisoned)?;
        let current = g.cases.get(&case.id).filter(|c| c.tenant_id == case.tenant_id).ok_or(StoreError::NotFound)?;
        if current.updated_at != expected {
            return Err(StoreError::Conflict);
        }
        g.cases.insert(case.id, case.clone());
        g.audit.push(audit);
        Ok(())
    }

    pub(super) fn get_case(&self, tenant: TenantId, id: CaseId) -> Result<Case, StoreError> {
        let g = self.inner.read().map_err(poisoned)?;
        g.cases.get(&id).filter(|c| c.tenant_id == tenant).cloned().ok_or(StoreError::NotFound)
    }

    pub(super) fn list_cases(&self, tenant: TenantId, page: Page) -> Result<(Vec<Case>, i64), StoreError> {
        let g = self.inner.read().map_err(poisoned)?;
        // Newest first: ids are UUIDv7 (time ordered).
        let all: Vec<&Case> = g.cases.values().rev().filter(|c| c.tenant_id == tenant).collect();
        let total = all.len() as i64;
        let items = all.into_iter().skip(page.offset as usize).take(page.limit as usize).cloned().collect();
        Ok((items, total))
    }

    pub(super) fn list_audit(&self, tenant: TenantId, page: Page) -> Result<(Vec<AuditRecord>, i64), StoreError> {
        let g = self.inner.read().map_err(poisoned)?;
        let all: Vec<&AuditRecord> = g.audit.iter().rev().filter(|a| a.tenant_id == tenant).collect();
        let total = all.len() as i64;
        let items = all.into_iter().skip(page.offset as usize).take(page.limit as usize).cloned().collect();
        Ok((items, total))
    }
}
