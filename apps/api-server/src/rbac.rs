//! Role → permission mapping (SECURITY / THREAT-MODEL §RBAC). Deny by default.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Role {
    SuperAdmin,
    TenantAdmin,
    SecurityAdmin,
    IncidentCommander,
    DfirAnalyst,
    ThreatHunter,
    EvidenceCustodian,
    Auditor,
    Viewer,
}

pub mod perm {
    pub const CASE_READ: &str = "case.read";
    pub const CASE_CREATE: &str = "case.create";
    pub const CASE_UPDATE: &str = "case.update";
    pub const CASE_CLOSE: &str = "case.close";
    pub const AUDIT_READ: &str = "audit.read";
    pub const MODULE_READ: &str = "module.read";
}

impl Role {
    pub fn permissions(&self) -> &'static [&'static str] {
        use perm::*;
        match self {
            Role::SuperAdmin | Role::TenantAdmin => {
                &[CASE_READ, CASE_CREATE, CASE_UPDATE, CASE_CLOSE, AUDIT_READ, MODULE_READ]
            }
            Role::IncidentCommander => &[CASE_READ, CASE_CREATE, CASE_UPDATE, CASE_CLOSE, MODULE_READ],
            Role::DfirAnalyst | Role::ThreatHunter => &[CASE_READ, CASE_CREATE, CASE_UPDATE, MODULE_READ],
            Role::SecurityAdmin => &[CASE_READ, AUDIT_READ, MODULE_READ],
            Role::EvidenceCustodian => &[CASE_READ, MODULE_READ],
            Role::Auditor => &[CASE_READ, AUDIT_READ, MODULE_READ],
            Role::Viewer => &[CASE_READ],
        }
    }

    pub fn has(&self, permission: &str) -> bool {
        self.permissions().contains(&permission)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn viewer_cannot_write() {
        assert!(Role::Viewer.has(perm::CASE_READ));
        assert!(!Role::Viewer.has(perm::CASE_CREATE));
    }

    #[test]
    fn only_privileged_roles_close_cases() {
        assert!(Role::IncidentCommander.has(perm::CASE_CLOSE));
        assert!(!Role::DfirAnalyst.has(perm::CASE_CLOSE));
    }

    #[test]
    fn auditor_reads_audit_but_cannot_modify_cases() {
        assert!(Role::Auditor.has(perm::AUDIT_READ));
        assert!(!Role::Auditor.has(perm::CASE_UPDATE));
    }
}
