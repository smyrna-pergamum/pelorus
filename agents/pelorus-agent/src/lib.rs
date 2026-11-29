//! PELORUS native agent library.
//!
//! v0.1 scope: OS-independent collectors behind the [`collectors::Collector`]
//! trait, evidence packaging (JSONL + signed manifest) and signed-task
//! verification. Enrollment, mTLS transport, spool and update land in Sprint 2
//! (see ROADMAP). There is deliberately **no** shell / arbitrary-exec task.

pub mod collectors;
pub mod keys;
pub mod package;

pub const AGENT_NAME: &str = "pelorus-agent";
pub const AGENT_VERSION: &str = env!("CARGO_PKG_VERSION");
