//! PELORUS domain primitives.
//!
//! Only *technical* primitives shared by every module live here (ids, tenant
//! context, severity). Module-specific business rules belong to their module.
//! The case aggregate lives here for v0.1 and moves to `modules/case-management`
//! once that module crate is split out (see ROADMAP, Sprint 2).

pub mod case;
pub mod ids;
pub mod severity;

pub use case::{Case, CaseStatus, NewCase, TransitionError};
pub use ids::{CaseId, EndpointId, EvidenceId, TenantId, UserId};
pub use severity::{Confidence, ConfidenceError, Severity};
