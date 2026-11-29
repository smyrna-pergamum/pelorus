//! Evidence packaging: raw records → JSONL file → SHA-256 → signed manifest.
//! The JSONL file is the evidence original; it is never rewritten.

use crate::{AGENT_NAME, AGENT_VERSION};
use chrono::Utc;
use ed25519_dalek::SigningKey;
use pelorus_domain::{CaseId, EndpointId, EvidenceId, TenantId};
use pelorus_evidence::{EvidenceManifest, SignedManifest, sha256_file};
use serde_json::Value;
use std::io::{BufWriter, Write};
use std::path::{Path, PathBuf};

pub struct PackageRequest<'a> {
    pub tenant_id: TenantId,
    pub case_id: CaseId,
    pub endpoint_id: EndpointId,
    pub artifact: &'a str,
    pub out_dir: &'a Path,
    pub key_id: &'a str,
    pub key: &'a SigningKey,
}

pub struct Package {
    pub evidence_path: PathBuf,
    pub manifest_path: PathBuf,
    pub manifest: SignedManifest,
}

pub fn write(req: &PackageRequest<'_>, records: &[Value]) -> Result<Package, String> {
    let evidence_id = EvidenceId::new();
    let name = format!("{}-{}.jsonl", req.artifact, evidence_id);
    let evidence_path = req.out_dir.join(&name);
    {
        let f = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true) // never overwrite existing evidence
            .open(&evidence_path)
            .map_err(|e| format!("{}: {e}", evidence_path.display()))?;
        let mut w = BufWriter::new(f);
        for r in records {
            serde_json::to_writer(&mut w, r).map_err(|e| e.to_string())?;
            w.write_all(b"\n").map_err(|e| e.to_string())?;
        }
        w.flush().map_err(|e| e.to_string())?;
    }
    let digest = sha256_file(&evidence_path).map_err(|e| e.to_string())?;
    let manifest = EvidenceManifest {
        evidence_id,
        tenant_id: req.tenant_id,
        case_id: req.case_id,
        endpoint_id: Some(req.endpoint_id),
        artifact: req.artifact.to_string(),
        original_name: name,
        algorithm: "SHA-256".into(),
        digest: digest.hex,
        size: digest.size,
        collected_at: Utc::now(),
        acquisition_method: AGENT_NAME.into(),
        collector: AGENT_NAME.into(),
        collector_version: AGENT_VERSION.into(),
    }
    .sign(req.key_id, req.key)
    .map_err(|e| e.to_string())?;
    let manifest_path = evidence_path.with_extension("manifest.json");
    let json = serde_json::to_vec_pretty(&manifest).map_err(|e| e.to_string())?;
    std::fs::write(&manifest_path, json).map_err(|e| format!("{}: {e}", manifest_path.display()))?;
    Ok(Package { evidence_path, manifest_path, manifest })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn package_verifies_and_detects_tampering() {
        let dir = tempfile::tempdir().expect("tmp");
        let key = SigningKey::from_bytes(&[5u8; 32]);
        let req = PackageRequest {
            tenant_id: TenantId::new(),
            case_id: CaseId::new(),
            endpoint_id: EndpointId::new(),
            artifact: "running_processes",
            out_dir: dir.path(),
            key_id: "agent-key",
            key: &key,
        };
        let rows =
            vec![serde_json::json!({"pid": 1, "name": "init"}), serde_json::json!({"pid": 2, "name": "kthreadd"})];
        let pkg = write(&req, &rows).expect("package");
        let open = || std::fs::File::open(&pkg.evidence_path).expect("open");
        pkg.manifest.verify_content("agent-key", &key.verifying_key(), open()).expect("intact");

        let mut tampered = std::fs::read(&pkg.evidence_path).expect("read");
        tampered[3] ^= 1;
        assert!(pkg.manifest.verify_content("agent-key", &key.verifying_key(), &tampered[..]).is_err());
    }
}
