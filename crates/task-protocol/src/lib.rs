//! Signed task envelopes (ADR-002).
//!
//! The agent never trusts a task just because it arrived over mTLS. It checks:
//! signing key, signature, payload hash, endpoint binding, issue/expiry window,
//! maximum lifetime, replay (task id + nonce) and the local capability policy.
//!
//! The signature covers a canonical, length-prefixed binary encoding with a
//! domain-separation tag, so no JSON/protobuf encoder quirk can change the
//! signed bytes. The same encoding is mirrored in `schemas/protobuf`.

mod replay;

pub use replay::{InMemoryReplayGuard, ReplayGuard};

use base64::Engine;
use base64::engine::general_purpose::STANDARD as B64;
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier, VerifyingKey};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::{BTreeMap, BTreeSet};
use thiserror::Error;
use uuid::Uuid;

const DOMAIN_TAG: &[u8] = b"PELORUS-TASK-ENVELOPE-V1";

/// Unsigned task body produced by the control plane.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TaskSpec {
    pub task_id: Uuid,
    pub tenant_id: Uuid,
    pub case_id: Uuid,
    pub endpoint_id: Uuid,
    /// e.g. `collect.process_list`, `collect.network_connections`.
    pub task_type: String,
    pub policy_id: String,
    pub policy_version: u32,
    pub approval_id: Option<Uuid>,
    /// Unix seconds.
    pub issued_at: i64,
    pub expires_at: i64,
    pub nonce: [u8; 16],
    pub payload: Vec<u8>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TaskEnvelope {
    pub spec: TaskSpec,
    pub payload_sha256: [u8; 32],
    pub signing_key_id: String,
    /// Base64 Ed25519 signature.
    pub signature: String,
}

fn put(buf: &mut Vec<u8>, bytes: &[u8]) {
    buf.extend_from_slice(&(bytes.len() as u64).to_be_bytes());
    buf.extend_from_slice(bytes);
}

fn canonical(spec: &TaskSpec, payload_sha256: &[u8; 32], key_id: &str) -> Vec<u8> {
    let mut b = Vec::with_capacity(256);
    put(&mut b, DOMAIN_TAG);
    put(&mut b, spec.task_id.as_bytes());
    put(&mut b, spec.tenant_id.as_bytes());
    put(&mut b, spec.case_id.as_bytes());
    put(&mut b, spec.endpoint_id.as_bytes());
    put(&mut b, spec.task_type.as_bytes());
    put(&mut b, spec.policy_id.as_bytes());
    put(&mut b, &spec.policy_version.to_be_bytes());
    match &spec.approval_id {
        Some(id) => put(&mut b, id.as_bytes()),
        None => put(&mut b, &[]),
    }
    put(&mut b, &spec.issued_at.to_be_bytes());
    put(&mut b, &spec.expires_at.to_be_bytes());
    put(&mut b, &spec.nonce);
    put(&mut b, payload_sha256);
    put(&mut b, key_id.as_bytes());
    b
}

fn sha256(bytes: &[u8]) -> [u8; 32] {
    Sha256::digest(bytes).into()
}

impl TaskSpec {
    pub fn sign(self, key_id: &str, key: &SigningKey) -> TaskEnvelope {
        let payload_sha256 = sha256(&self.payload);
        let sig = key.sign(&canonical(&self, &payload_sha256, key_id));
        TaskEnvelope {
            spec: self,
            payload_sha256,
            signing_key_id: key_id.to_string(),
            signature: B64.encode(sig.to_bytes()),
        }
    }
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum TaskRejection {
    #[error("unknown signing key `{0}`")]
    UnknownKey(String),
    #[error("signature invalid")]
    BadSignature,
    #[error("payload hash mismatch")]
    PayloadHashMismatch,
    #[error("task is bound to another endpoint")]
    WrongEndpoint,
    #[error("task is bound to another tenant")]
    WrongTenant,
    #[error("task not yet valid")]
    NotYetValid,
    #[error("task expired")]
    Expired,
    #[error("task lifetime {0}s exceeds the allowed maximum")]
    LifetimeTooLong(i64),
    #[error("task replayed")]
    Replay,
    #[error("task type `{0}` is not permitted by local policy")]
    CapabilityDenied(String),
    #[error("task type `{0}` requires an approval id")]
    ApprovalRequired(String),
}

/// Agent-local verification policy. Built from the enrollment bundle.
#[derive(Debug, Clone)]
pub struct VerifierPolicy {
    pub endpoint_id: Uuid,
    pub tenant_id: Uuid,
    pub trusted_keys: BTreeMap<String, VerifyingKey>,
    /// Task types this agent build/config is allowed to execute.
    pub allowed_task_types: BTreeSet<String>,
    /// Task types that must carry an approval id (deep forensics, response).
    pub approval_required: BTreeSet<String>,
    pub max_lifetime_secs: i64,
    pub clock_skew_secs: i64,
}

impl VerifierPolicy {
    pub fn verify(&self, env: &TaskEnvelope, now_unix: i64, replay: &mut dyn ReplayGuard) -> Result<(), TaskRejection> {
        // 1. Cryptography first: nothing else is trusted until the signature is.
        let key = self
            .trusted_keys
            .get(&env.signing_key_id)
            .ok_or_else(|| TaskRejection::UnknownKey(env.signing_key_id.clone()))?;
        if sha256(&env.spec.payload) != env.payload_sha256 {
            return Err(TaskRejection::PayloadHashMismatch);
        }
        let raw = B64.decode(&env.signature).map_err(|_| TaskRejection::BadSignature)?;
        let sig = Signature::from_slice(&raw).map_err(|_| TaskRejection::BadSignature)?;
        key.verify(&canonical(&env.spec, &env.payload_sha256, &env.signing_key_id), &sig)
            .map_err(|_| TaskRejection::BadSignature)?;

        // 2. Binding.
        let s = &env.spec;
        if s.endpoint_id != self.endpoint_id {
            return Err(TaskRejection::WrongEndpoint);
        }
        if s.tenant_id != self.tenant_id {
            return Err(TaskRejection::WrongTenant);
        }

        // 3. Time window.
        if s.issued_at > now_unix + self.clock_skew_secs {
            return Err(TaskRejection::NotYetValid);
        }
        if now_unix > s.expires_at + self.clock_skew_secs {
            return Err(TaskRejection::Expired);
        }
        let lifetime = s.expires_at - s.issued_at;
        if lifetime > self.max_lifetime_secs || lifetime < 0 {
            return Err(TaskRejection::LifetimeTooLong(lifetime));
        }

        // 4. Local capability policy.
        if !self.allowed_task_types.contains(&s.task_type) {
            return Err(TaskRejection::CapabilityDenied(s.task_type.clone()));
        }
        if self.approval_required.contains(&s.task_type) && s.approval_id.is_none() {
            return Err(TaskRejection::ApprovalRequired(s.task_type.clone()));
        }

        // 5. Replay last, so rejected tasks do not consume a nonce.
        if !replay.check_and_record(s.task_id, s.nonce, s.expires_at + self.clock_skew_secs, now_unix) {
            return Err(TaskRejection::Replay);
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const NOW: i64 = 1_796_040_000;

    fn key() -> SigningKey {
        SigningKey::from_bytes(&[3u8; 32])
    }

    fn policy(endpoint: Uuid, tenant: Uuid) -> VerifierPolicy {
        VerifierPolicy {
            endpoint_id: endpoint,
            tenant_id: tenant,
            trusted_keys: [("task-key-01".to_string(), key().verifying_key())].into(),
            allowed_task_types: ["collect.process_list", "collect.memory"].iter().map(|s| s.to_string()).collect(),
            approval_required: ["collect.memory".to_string()].into(),
            max_lifetime_secs: 3600,
            clock_skew_secs: 30,
        }
    }

    fn spec(endpoint: Uuid, tenant: Uuid, task_type: &str) -> TaskSpec {
        TaskSpec {
            task_id: Uuid::new_v4(),
            tenant_id: tenant,
            case_id: Uuid::new_v4(),
            endpoint_id: endpoint,
            task_type: task_type.into(),
            policy_id: "windows-initial-triage".into(),
            policy_version: 1,
            approval_id: None,
            issued_at: NOW,
            expires_at: NOW + 900,
            nonce: [1u8; 16],
            payload: br#"{"limit":100}"#.to_vec(),
        }
    }

    fn setup() -> (Uuid, Uuid, VerifierPolicy, InMemoryReplayGuard) {
        let (e, t) = (Uuid::new_v4(), Uuid::new_v4());
        (e, t, policy(e, t), InMemoryReplayGuard::default())
    }

    #[test]
    fn valid_task_is_accepted_once() {
        let (e, t, p, mut g) = setup();
        let env = spec(e, t, "collect.process_list").sign("task-key-01", &key());
        assert_eq!(p.verify(&env, NOW + 5, &mut g), Ok(()));
        assert_eq!(p.verify(&env, NOW + 6, &mut g), Err(TaskRejection::Replay));
    }

    #[test]
    fn tampering_any_field_breaks_signature() {
        let (e, t, p, mut g) = setup();
        let mut env = spec(e, t, "collect.process_list").sign("task-key-01", &key());
        env.spec.expires_at += 10_000;
        assert_eq!(p.verify(&env, NOW, &mut g), Err(TaskRejection::BadSignature));

        let mut env = spec(e, t, "collect.process_list").sign("task-key-01", &key());
        env.spec.payload = b"{}".to_vec();
        assert_eq!(p.verify(&env, NOW, &mut g), Err(TaskRejection::PayloadHashMismatch));

        let mut env = spec(e, t, "collect.process_list").sign("task-key-01", &key());
        env.spec.payload = b"{}".to_vec();
        env.payload_sha256 = sha256(b"{}");
        assert_eq!(p.verify(&env, NOW, &mut g), Err(TaskRejection::BadSignature));
    }

    #[test]
    fn forged_or_unknown_key_rejected() {
        let (e, t, p, mut g) = setup();
        let forged = spec(e, t, "collect.process_list").sign("task-key-01", &SigningKey::from_bytes(&[4u8; 32]));
        assert_eq!(p.verify(&forged, NOW, &mut g), Err(TaskRejection::BadSignature));
        let unknown = spec(e, t, "collect.process_list").sign("rogue", &key());
        assert!(matches!(p.verify(&unknown, NOW, &mut g), Err(TaskRejection::UnknownKey(_))));
    }

    #[test]
    fn endpoint_and_tenant_binding() {
        let (e, t, p, mut g) = setup();
        let other_ep = spec(Uuid::new_v4(), t, "collect.process_list").sign("task-key-01", &key());
        assert_eq!(p.verify(&other_ep, NOW, &mut g), Err(TaskRejection::WrongEndpoint));
        let other_t = spec(e, Uuid::new_v4(), "collect.process_list").sign("task-key-01", &key());
        assert_eq!(p.verify(&other_t, NOW, &mut g), Err(TaskRejection::WrongTenant));
    }

    #[test]
    fn time_window_enforced() {
        let (e, t, p, mut g) = setup();
        let env = spec(e, t, "collect.process_list").sign("task-key-01", &key());
        assert_eq!(p.verify(&env, NOW + 900 + 31, &mut g), Err(TaskRejection::Expired));
        assert_eq!(p.verify(&env, NOW - 31, &mut g), Err(TaskRejection::NotYetValid));
        let mut long = spec(e, t, "collect.process_list");
        long.expires_at = NOW + 7200;
        let env = long.sign("task-key-01", &key());
        assert_eq!(p.verify(&env, NOW, &mut g), Err(TaskRejection::LifetimeTooLong(7200)));
    }

    #[test]
    fn capability_and_approval_enforced() {
        let (e, t, p, mut g) = setup();
        let shell = spec(e, t, "exec.shell").sign("task-key-01", &key());
        assert_eq!(p.verify(&shell, NOW, &mut g), Err(TaskRejection::CapabilityDenied("exec.shell".into())));

        let mem = spec(e, t, "collect.memory").sign("task-key-01", &key());
        assert_eq!(p.verify(&mem, NOW, &mut g), Err(TaskRejection::ApprovalRequired("collect.memory".into())));

        let mut approved = spec(e, t, "collect.memory");
        approved.approval_id = Some(Uuid::new_v4());
        assert_eq!(p.verify(&approved.sign("task-key-01", &key()), NOW, &mut g), Ok(()));
    }

    #[test]
    fn rejected_task_does_not_burn_nonce() {
        let (e, t, p, mut g) = setup();
        let env = spec(e, t, "collect.process_list").sign("task-key-01", &key());
        assert!(p.verify(&env, NOW - 100, &mut g).is_err());
        assert_eq!(p.verify(&env, NOW, &mut g), Ok(()));
    }

    #[test]
    fn envelope_json_roundtrip() {
        let (e, t, p, mut g) = setup();
        let env = spec(e, t, "collect.process_list").sign("task-key-01", &key());
        let back: TaskEnvelope = serde_json::from_str(&serde_json::to_string(&env).expect("ser")).expect("de");
        assert_eq!(p.verify(&back, NOW, &mut g), Ok(()));
    }
}
