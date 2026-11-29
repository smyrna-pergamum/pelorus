//! Velociraptor collection backend (ADR-004).
//!
//! Velociraptor is AGPL-3.0. PELORUS therefore **never links, vendors or
//! modifies** Velociraptor code. This crate talks to a separately deployed,
//! unmodified Velociraptor server through its documented command-line API
//! client (`velociraptor --api_config <file> query ...`), i.e. across a
//! process boundary. The customer (or PELORUS deployment tooling, shipping
//! the upstream binary with its licence and source offer) operates the server.
//!
//! Security:
//! * No shell is ever used: arguments are passed as an argv vector.
//! * Values never get spliced into VQL. They are validated *and* passed as
//!   query environment variables (`--env Name=value`), referenced by name.

mod artifacts;
mod runner;
mod vql;

pub use artifacts::{ArtifactMapping, TargetOs, map_artifact};
pub use runner::{CliRunner, CliRunnerConfig, QueryRunner};
pub use vql::{ArtifactName, ClientId, FlowId, Query, VqlError};

use serde::{Deserialize, Serialize};
use serde_json::Value;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum VelociraptorError {
    #[error(transparent)]
    Vql(#[from] VqlError),
    #[error("velociraptor binary failed to start: {0}")]
    Spawn(std::io::Error),
    #[error("velociraptor output exceeded {0} bytes; query aborted")]
    OutputTooLarge(usize),
    #[error("velociraptor query timed out after {0}s")]
    Timeout(u64),
    #[error("velociraptor exited with status {status}: {stderr}")]
    Failed { status: i32, stderr: String },
    #[error("velociraptor returned invalid JSONL at line {line}: {source}")]
    BadOutput { line: usize, source: serde_json::Error },
    #[error("velociraptor response missing field `{0}`")]
    MissingField(&'static str),
    #[error("no Velociraptor artifact mapped for `{artifact}` on {os:?}")]
    Unmapped { artifact: String, os: TargetOs },
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VrClient {
    pub client_id: String,
    pub hostname: Option<String>,
    pub os: Option<String>,
    pub last_seen_at: Option<i64>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum FlowState {
    Running,
    Finished,
    Error,
    Unknown,
}

/// High-level collection API used by the PELORUS Collection Engine.
pub struct VelociraptorBackend<R: QueryRunner> {
    runner: R,
}

impl<R: QueryRunner> VelociraptorBackend<R> {
    pub fn new(runner: R) -> Self {
        Self { runner }
    }

    pub async fn list_clients(&self) -> Result<Vec<VrClient>, VelociraptorError> {
        let rows = self.runner.run(&vql::list_clients()).await?;
        Ok(rows
            .iter()
            .filter_map(|r| {
                Some(VrClient {
                    client_id: r.get("client_id")?.as_str()?.to_string(),
                    hostname: str_field(r, "hostname"),
                    os: str_field(r, "os"),
                    last_seen_at: r.get("last_seen_at").and_then(Value::as_i64),
                })
            })
            .collect())
    }

    /// Schedule a collection of PELORUS artifacts (e.g. `running_processes`)
    /// on a client. Returns the Velociraptor flow id.
    pub async fn start_collection(
        &self,
        client: &ClientId,
        os: TargetOs,
        pelorus_artifacts: &[&str],
    ) -> Result<FlowId, VelociraptorError> {
        let mut names = Vec::with_capacity(pelorus_artifacts.len());
        for a in pelorus_artifacts {
            let m = map_artifact(a, os).ok_or_else(|| VelociraptorError::Unmapped { artifact: a.to_string(), os })?;
            names.push(ArtifactName::new(m.velociraptor_artifact)?);
        }
        let rows = self.runner.run(&vql::collect_client(client, &names)?).await?;
        let flow = rows
            .first()
            .and_then(|r| r.get("flow_id"))
            .and_then(Value::as_str)
            .ok_or(VelociraptorError::MissingField("flow_id"))?;
        Ok(FlowId::new(flow)?)
    }

    pub async fn flow_state(&self, client: &ClientId, flow: &FlowId) -> Result<FlowState, VelociraptorError> {
        let rows = self.runner.run(&vql::flow_state(client, flow)).await?;
        let state = rows.first().and_then(|r| r.get("state")).and_then(Value::as_str).unwrap_or("");
        Ok(match state {
            "RUNNING" => FlowState::Running,
            "FINISHED" => FlowState::Finished,
            "ERROR" => FlowState::Error,
            _ => FlowState::Unknown,
        })
    }

    /// Fetch raw result rows. Raw output is preserved verbatim by the caller
    /// as evidence; normalisation happens in the Analysis Engine.
    pub async fn results(
        &self,
        client: &ClientId,
        flow: &FlowId,
        artifact: &ArtifactName,
    ) -> Result<Vec<Value>, VelociraptorError> {
        self.runner.run(&vql::flow_results(client, flow, artifact)).await
    }
}

fn str_field(v: &Value, k: &str) -> Option<String> {
    v.get(k).and_then(Value::as_str).map(String::from)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Mutex;

    /// Fake runner: records queries, returns canned rows.
    struct Fake {
        rows: Vec<Value>,
        seen: Mutex<Vec<Query>>,
    }

    impl QueryRunner for Fake {
        async fn run(&self, q: &Query) -> Result<Vec<Value>, VelociraptorError> {
            self.seen.lock().map(|mut s| s.push(q.clone())).ok();
            Ok(self.rows.clone())
        }
    }

    fn fake(rows: Vec<Value>) -> VelociraptorBackend<Fake> {
        VelociraptorBackend::new(Fake { rows, seen: Mutex::new(vec![]) })
    }

    #[tokio::test]
    async fn start_collection_maps_artifacts_and_returns_flow() {
        let b = fake(vec![serde_json::json!({"flow_id": "F.CT1234ABCD"})]);
        let client = ClientId::new("C.1234567890abcdef").expect("valid");
        let flow = b
            .start_collection(&client, TargetOs::Windows, &["running_processes", "network_connections"])
            .await
            .expect("flow");
        assert_eq!(flow.as_str(), "F.CT1234ABCD");
        let seen = b.runner.seen.lock().expect("lock");
        let q = &seen[0];
        assert!(q.env.iter().any(|(k, v)| k == "Artifacts" && v.contains("Windows.System.Pslist")));
        assert!(!q.vql.contains("C.1234567890abcdef"), "values must not be spliced into VQL");
    }

    #[tokio::test]
    async fn unmapped_artifact_is_an_error() {
        let b = fake(vec![]);
        let client = ClientId::new("C.1234567890abcdef").expect("valid");
        let err = b.start_collection(&client, TargetOs::Linux, &["registry_persistence"]).await.unwrap_err();
        assert!(matches!(err, VelociraptorError::Unmapped { .. }));
    }

    #[tokio::test]
    async fn missing_flow_id_is_reported() {
        let b = fake(vec![serde_json::json!({})]);
        let client = ClientId::new("C.1234567890abcdef").expect("valid");
        let err = b.start_collection(&client, TargetOs::Linux, &["running_processes"]).await.unwrap_err();
        assert!(matches!(err, VelociraptorError::MissingField("flow_id")));
    }

    #[tokio::test]
    async fn flow_state_parsing() {
        let client = ClientId::new("C.1234567890abcdef").expect("valid");
        let flow = FlowId::new("F.ABC").expect("valid");
        let b = fake(vec![serde_json::json!({"state": "FINISHED"})]);
        assert_eq!(b.flow_state(&client, &flow).await.expect("state"), FlowState::Finished);
    }

    #[tokio::test]
    async fn list_clients_skips_malformed_rows() {
        let b = fake(vec![
            serde_json::json!({"client_id": "C.1", "hostname": "ws01", "os": "windows", "last_seen_at": 1}),
            serde_json::json!({"hostname": "no-id"}),
        ]);
        let clients = b.list_clients().await.expect("clients");
        assert_eq!(clients.len(), 1);
        assert_eq!(clients[0].hostname.as_deref(), Some("ws01"));
    }
}
