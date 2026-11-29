//! Case aggregate and its lifecycle state machine (DESIGN §CORE-03).
//!
//! NEW → OPEN → INVESTIGATING → CONTAINMENT → ERADICATION → RECOVERY → CLOSED
//!
//! All transitions are validated here. The aggregate is immutable: every
//! operation returns a new `Case` value.

use crate::ids::{CaseId, TenantId, UserId};
use crate::severity::Severity;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum CaseStatus {
    New,
    Open,
    Investigating,
    Containment,
    Eradication,
    Recovery,
    Closed,
}

impl CaseStatus {
    pub const fn as_str(&self) -> &'static str {
        match self {
            Self::New => "new",
            Self::Open => "open",
            Self::Investigating => "investigating",
            Self::Containment => "containment",
            Self::Eradication => "eradication",
            Self::Recovery => "recovery",
            Self::Closed => "closed",
        }
    }

    pub fn parse(s: &str) -> Option<Self> {
        Some(match s {
            "new" => Self::New,
            "open" => Self::Open,
            "investigating" => Self::Investigating,
            "containment" => Self::Containment,
            "eradication" => Self::Eradication,
            "recovery" => Self::Recovery,
            "closed" => Self::Closed,
            _ => return None,
        })
    }

    /// Allowed forward transitions. Any non-closed case may be closed
    /// directly (e.g. false positive); closed cases may be re-opened.
    pub fn can_transition_to(&self, next: CaseStatus) -> bool {
        use CaseStatus::*;
        matches!(
            (self, next),
            (New, Open)
                | (Open, Investigating)
                | (Investigating, Containment)
                | (Containment, Eradication)
                | (Eradication, Recovery)
                | (Recovery, Closed)
                | (Closed, Open)
        ) || (*self != Closed && next == Closed)
    }
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum TransitionError {
    #[error("invalid case transition {from:?} -> {to:?}")]
    Invalid { from: CaseStatus, to: CaseStatus },
}

/// Validated input for creating a case.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct NewCase {
    pub title: String,
    pub description: Option<String>,
    pub severity: Severity,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Case {
    pub id: CaseId,
    pub tenant_id: TenantId,
    pub title: String,
    pub description: Option<String>,
    pub severity: Severity,
    pub status: CaseStatus,
    pub created_by: UserId,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl Case {
    pub fn open(tenant_id: TenantId, created_by: UserId, input: NewCase, now: DateTime<Utc>) -> Self {
        Self {
            id: CaseId::new(),
            tenant_id,
            title: input.title,
            description: input.description,
            severity: input.severity,
            status: CaseStatus::New,
            created_by,
            created_at: now,
            updated_at: now,
        }
    }

    pub fn transition(&self, next: CaseStatus, now: DateTime<Utc>) -> Result<Self, TransitionError> {
        if !self.status.can_transition_to(next) {
            return Err(TransitionError::Invalid { from: self.status, to: next });
        }
        Ok(Self { status: next, updated_at: now, ..self.clone() })
    }

    pub fn with_severity(&self, severity: Severity, now: DateTime<Utc>) -> Self {
        Self { severity, updated_at: now, ..self.clone() }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> Case {
        Case::open(
            TenantId::new(),
            UserId::new(),
            NewCase { title: "Suspicious PowerShell".into(), description: None, severity: Severity::High },
            Utc::now(),
        )
    }

    #[test]
    fn new_case_starts_in_new_state() {
        assert_eq!(sample().status, CaseStatus::New);
    }

    #[test]
    fn full_lifecycle_is_allowed() {
        use CaseStatus::*;
        let mut case = sample();
        for next in [Open, Investigating, Containment, Eradication, Recovery, Closed] {
            case = case.transition(next, Utc::now()).expect("valid transition");
        }
        assert_eq!(case.status, Closed);
    }

    #[test]
    fn skipping_states_is_rejected() {
        let case = sample();
        let err = case.transition(CaseStatus::Eradication, Utc::now()).unwrap_err();
        assert_eq!(err, TransitionError::Invalid { from: CaseStatus::New, to: CaseStatus::Eradication });
    }

    #[test]
    fn transition_does_not_mutate_original() {
        let case = sample();
        let _ = case.transition(CaseStatus::Open, Utc::now());
        assert_eq!(case.status, CaseStatus::New);
    }

    #[test]
    fn any_open_state_can_close_and_closed_can_reopen() {
        let case = sample().transition(CaseStatus::Closed, Utc::now()).expect("close");
        assert!(case.transition(CaseStatus::Open, Utc::now()).is_ok());
        assert!(case.transition(CaseStatus::Investigating, Utc::now()).is_err());
    }

    #[test]
    fn status_string_roundtrip() {
        for s in ["new", "open", "investigating", "containment", "eradication", "recovery", "closed"] {
            assert_eq!(CaseStatus::parse(s).map(|c| c.as_str()), Some(s));
        }
    }
}
