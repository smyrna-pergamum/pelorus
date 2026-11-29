//! Validated identifiers and parameterised VQL. VQL text is static; every
//! user-influenced value travels in `env` and is referenced by name.

use thiserror::Error;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum VqlError {
    #[error("invalid Velociraptor client id `{0}`")]
    ClientId(String),
    #[error("invalid Velociraptor flow id `{0}`")]
    FlowId(String),
    #[error("invalid Velociraptor artifact name `{0}`")]
    Artifact(String),
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Query {
    pub vql: &'static str,
    pub env: Vec<(String, String)>,
}

/// `C.` followed by 16 lowercase hex chars.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ClientId(String);

impl ClientId {
    pub fn new(s: &str) -> Result<Self, VqlError> {
        let ok = s.len() == 18
            && s.starts_with("C.")
            && s[2..].chars().all(|c| c.is_ascii_digit() || ('a'..='f').contains(&c));
        if ok { Ok(Self(s.to_string())) } else { Err(VqlError::ClientId(s.to_string())) }
    }
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// `F.` followed by uppercase alphanumerics.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FlowId(String);

impl FlowId {
    pub fn new(s: &str) -> Result<Self, VqlError> {
        let ok = s.len() > 2
            && s.len() <= 64
            && s.starts_with("F.")
            && s[2..].chars().all(|c| c.is_ascii_uppercase() || c.is_ascii_digit());
        if ok { Ok(Self(s.to_string())) } else { Err(VqlError::FlowId(s.to_string())) }
    }
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

/// Dotted artifact name, e.g. `Windows.System.Pslist`, optional `/Source`.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ArtifactName(String);

impl ArtifactName {
    pub fn new(s: &str) -> Result<Self, VqlError> {
        let ok = !s.is_empty()
            && s.len() <= 200
            && s.chars().next().is_some_and(|c| c.is_ascii_alphabetic())
            && s.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '/'));
        if ok { Ok(Self(s.to_string())) } else { Err(VqlError::Artifact(s.to_string())) }
    }
    pub fn as_str(&self) -> &str {
        &self.0
    }
}

pub(crate) fn list_clients() -> Query {
    Query {
        vql: "SELECT client_id, os_info.hostname AS hostname, os_info.system AS os, \
              last_seen_at FROM clients()",
        env: vec![],
    }
}

pub(crate) fn collect_client(client: &ClientId, artifacts: &[ArtifactName]) -> Result<Query, VqlError> {
    // Artifacts passed as a comma-joined env var and split inside VQL.
    let joined = artifacts.iter().map(ArtifactName::as_str).collect::<Vec<_>>().join(",");
    Ok(Query {
        vql: "SELECT collect_client(client_id=ClientId, artifacts=split(string=Artifacts, sep=',')).flow_id \
              AS flow_id FROM scope()",
        env: vec![("ClientId".into(), client.as_str().into()), ("Artifacts".into(), joined)],
    })
}

pub(crate) fn flow_state(client: &ClientId, flow: &FlowId) -> Query {
    Query {
        vql: "SELECT state FROM flows(client_id=ClientId, flow_id=FlowId)",
        env: vec![("ClientId".into(), client.as_str().into()), ("FlowId".into(), flow.as_str().into())],
    }
}

pub(crate) fn flow_results(client: &ClientId, flow: &FlowId, artifact: &ArtifactName) -> Query {
    Query {
        vql: "SELECT * FROM source(client_id=ClientId, flow_id=FlowId, artifact=Artifact)",
        env: vec![
            ("ClientId".into(), client.as_str().into()),
            ("FlowId".into(), flow.as_str().into()),
            ("Artifact".into(), artifact.as_str().into()),
        ],
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn client_id_validation() {
        assert!(ClientId::new("C.1234567890abcdef").is_ok());
        for bad in ["C.123", "c.1234567890abcdef", "C.1234567890abcdeg", "C.1234567890abcde'", "' OR 1=1"] {
            assert!(ClientId::new(bad).is_err(), "{bad}");
        }
    }

    #[test]
    fn flow_and_artifact_validation_blocks_injection() {
        assert!(FlowId::new("F.CT1ABC").is_ok());
        assert!(FlowId::new("F.x') FROM info()").is_err());
        assert!(ArtifactName::new("Windows.System.Pslist").is_ok());
        assert!(ArtifactName::new("Windows.KapeFiles.Targets/All File Metadata").is_err());
        assert!(ArtifactName::new("X'), execve(argv=['sh'])").is_err());
    }

    #[test]
    fn vql_text_is_static() {
        let c = ClientId::new("C.1234567890abcdef").expect("valid");
        let a = [ArtifactName::new("Generic.Client.Info").expect("valid")];
        let q = collect_client(&c, &a).expect("query");
        assert!(!q.vql.contains(c.as_str()));
        assert_eq!(q.env[1].1, "Generic.Client.Info");
    }
}
