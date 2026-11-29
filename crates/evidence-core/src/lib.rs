//! Evidence integrity (ADR-003).
//!
//! Two distinct guarantees, never conflated:
//! * **Content hash** (SHA-256) — proves the evidence bytes are unchanged.
//! * **Manifest signature** (Ed25519) — proves *who* produced the manifest
//!   and that its metadata (case, endpoint, time, collector) is unchanged.

use base64::Engine;
use base64::engine::general_purpose::STANDARD as B64;
use chrono::{DateTime, Utc};
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier, VerifyingKey};
use pelorus_domain::{CaseId, EndpointId, EvidenceId, TenantId};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::io::Read;
use std::path::Path;
use thiserror::Error;

const CHUNK: usize = 1024 * 1024;

#[derive(Debug, Error)]
pub enum EvidenceError {
    #[error("i/o error while hashing evidence: {0}")]
    Io(#[from] std::io::Error),
    #[error("evidence hash mismatch: expected {expected}, got {actual}")]
    HashMismatch { expected: String, actual: String },
    #[error("evidence size mismatch: expected {expected}, got {actual}")]
    SizeMismatch { expected: u64, actual: u64 },
    #[error("manifest signature invalid")]
    BadSignature,
    #[error("manifest signed by unexpected key `{0}`")]
    UnexpectedKey(String),
    #[error("manifest encoding failed: {0}")]
    Encoding(String),
}

/// Result of hashing a stream.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Digest256 {
    pub hex: String,
    pub size: u64,
}

/// Hash any reader in 1 MiB chunks (constant memory; works for 10 GB+ images).
pub fn sha256_reader<R: Read>(mut reader: R) -> Result<Digest256, EvidenceError> {
    let mut hasher = Sha256::new();
    let mut buf = vec![0u8; CHUNK];
    let mut size = 0u64;
    loop {
        let n = reader.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
        size += n as u64;
    }
    Ok(Digest256 { hex: hex::encode(hasher.finalize()), size })
}

pub fn sha256_file(path: &Path) -> Result<Digest256, EvidenceError> {
    sha256_reader(std::fs::File::open(path)?)
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EvidenceManifest {
    pub evidence_id: EvidenceId,
    pub tenant_id: TenantId,
    pub case_id: CaseId,
    pub endpoint_id: Option<EndpointId>,
    /// Artifact type, e.g. `windows.evtx`, `process_list`.
    pub artifact: String,
    pub original_name: String,
    pub algorithm: String,
    pub digest: String,
    pub size: u64,
    pub collected_at: DateTime<Utc>,
    /// Acquisition method, e.g. `pelorus-agent`, `velociraptor`, `upload`.
    pub acquisition_method: String,
    pub collector: String,
    pub collector_version: String,
}

impl EvidenceManifest {
    fn canonical_bytes(&self) -> Result<Vec<u8>, EvidenceError> {
        serde_json::to_vec(self).map_err(|e| EvidenceError::Encoding(e.to_string()))
    }

    pub fn sign(&self, key_id: &str, key: &SigningKey) -> Result<SignedManifest, EvidenceError> {
        let sig = key.sign(&self.canonical_bytes()?);
        Ok(SignedManifest {
            manifest: self.clone(),
            signature_key_id: key_id.to_string(),
            signature: B64.encode(sig.to_bytes()),
        })
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SignedManifest {
    pub manifest: EvidenceManifest,
    pub signature_key_id: String,
    pub signature: String,
}

impl SignedManifest {
    pub fn verify_signature(&self, key_id: &str, key: &VerifyingKey) -> Result<(), EvidenceError> {
        if self.signature_key_id != key_id {
            return Err(EvidenceError::UnexpectedKey(self.signature_key_id.clone()));
        }
        let raw = B64.decode(&self.signature).map_err(|_| EvidenceError::BadSignature)?;
        let sig = Signature::from_slice(&raw).map_err(|_| EvidenceError::BadSignature)?;
        key.verify(&self.manifest.canonical_bytes()?, &sig).map_err(|_| EvidenceError::BadSignature)
    }

    /// Full verification: manifest signature **and** content hash/size.
    pub fn verify_content<R: Read>(&self, key_id: &str, key: &VerifyingKey, content: R) -> Result<(), EvidenceError> {
        self.verify_signature(key_id, key)?;
        let actual = sha256_reader(content)?;
        if actual.size != self.manifest.size {
            return Err(EvidenceError::SizeMismatch { expected: self.manifest.size, actual: actual.size });
        }
        if !constant_time_eq(actual.hex.as_bytes(), self.manifest.digest.as_bytes()) {
            return Err(EvidenceError::HashMismatch { expected: self.manifest.digest.clone(), actual: actual.hex });
        }
        Ok(())
    }
}

fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    a.len() == b.len() && a.iter().zip(b).fold(0u8, |acc, (x, y)| acc | (x ^ y)) == 0
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;

    fn key() -> SigningKey {
        SigningKey::from_bytes(&[42u8; 32])
    }

    fn manifest_for(bytes: &[u8]) -> EvidenceManifest {
        let d = sha256_reader(bytes).expect("hash");
        EvidenceManifest {
            evidence_id: EvidenceId::new(),
            tenant_id: TenantId::new(),
            case_id: CaseId::new(),
            endpoint_id: Some(EndpointId::new()),
            artifact: "windows.evtx".into(),
            original_name: "Security.evtx".into(),
            algorithm: "SHA-256".into(),
            digest: d.hex,
            size: d.size,
            collected_at: Utc::now(),
            acquisition_method: "pelorus-agent".into(),
            collector: "pelorus-agent".into(),
            collector_version: "0.1.0".into(),
        }
    }

    #[test]
    fn known_sha256_vector() {
        let d = sha256_reader(&b"abc"[..]).expect("hash");
        assert_eq!(d.hex, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
        assert_eq!(d.size, 3);
    }

    #[test]
    fn hashes_files_larger_than_one_chunk() {
        let mut f = tempfile::NamedTempFile::new().expect("tmp");
        let data = vec![0xABu8; CHUNK * 2 + 17];
        f.write_all(&data).expect("write");
        let d = sha256_file(f.path()).expect("hash");
        assert_eq!(d.size, data.len() as u64);
        assert_eq!(d, sha256_reader(&data[..]).expect("hash"));
    }

    #[test]
    fn untouched_evidence_verifies() {
        let data = b"original evidence bytes";
        let signed = manifest_for(data).sign("evidence-key-01", &key()).expect("sign");
        signed.verify_content("evidence-key-01", &key().verifying_key(), &data[..]).expect("valid");
    }

    #[test]
    fn tampered_content_is_detected() {
        let signed = manifest_for(b"original evidence bytes").sign("k", &key()).expect("sign");
        let err = signed.verify_content("k", &key().verifying_key(), &b"original evidence byteZ"[..]).unwrap_err();
        assert!(matches!(err, EvidenceError::HashMismatch { .. }));
        let err = signed.verify_content("k", &key().verifying_key(), &b"short"[..]).unwrap_err();
        assert!(matches!(err, EvidenceError::SizeMismatch { .. }));
    }

    #[test]
    fn tampered_manifest_metadata_is_detected() {
        let data = b"x";
        let mut signed = manifest_for(data).sign("k", &key()).expect("sign");
        signed.manifest.case_id = CaseId::new(); // re-parent evidence to another case
        assert!(matches!(signed.verify_signature("k", &key().verifying_key()), Err(EvidenceError::BadSignature)));
    }

    #[test]
    fn wrong_key_id_rejected() {
        let signed = manifest_for(b"x").sign("k1", &key()).expect("sign");
        assert!(matches!(signed.verify_signature("k2", &key().verifying_key()), Err(EvidenceError::UnexpectedKey(_))));
    }
}
