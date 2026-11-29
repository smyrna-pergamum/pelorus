//! Agent evidence-signing key. v0.1: hex seed file created by `keygen`.
//! Sprint 2: key generated at enrollment and stored in the OS keystore
//! (DPAPI / Keychain / TPM-backed where available).
//!
//! The seed file is created atomically (`create_new`, no check-then-write race)
//! and, on Unix, with mode 0600. On Windows it inherits the ACL of its directory,
//! which must be restricted to the agent service account (installer, CT-020).
//! The public key is written next to it (`<key>.pub`) for verifiers.

use ed25519_dalek::{SigningKey, VerifyingKey};
use std::io::Write;
use std::path::{Path, PathBuf};

fn create_private(path: &Path) -> std::io::Result<std::fs::File> {
    let mut opts = std::fs::OpenOptions::new();
    opts.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        opts.mode(0o600);
    }
    opts.open(path)
}

pub fn public_path(key: &Path) -> PathBuf {
    let mut p = key.as_os_str().to_owned();
    p.push(".pub");
    PathBuf::from(p)
}

pub fn generate(path: &Path) -> Result<SigningKey, String> {
    let mut seed = [0u8; 32];
    getrandom::getrandom(&mut seed).map_err(|e| format!("os rng: {e}"))?;
    let mut f = create_private(path).map_err(|e| match e.kind() {
        std::io::ErrorKind::AlreadyExists => format!("{} already exists; refusing to overwrite a key", path.display()),
        _ => format!("{}: {e}", path.display()),
    })?;
    f.write_all(hex::encode(seed).as_bytes()).map_err(|e| format!("{}: {e}", path.display()))?;
    let key = SigningKey::from_bytes(&seed);
    let pub_path = public_path(path);
    std::fs::write(&pub_path, hex::encode(key.verifying_key().to_bytes()))
        .map_err(|e| format!("{}: {e}", pub_path.display()))?;
    Ok(key)
}

pub fn load(path: &Path) -> Result<SigningKey, String> {
    let hexs = std::fs::read_to_string(path).map_err(|e| format!("{}: {e}", path.display()))?;
    let raw = hex::decode(hexs.trim()).map_err(|e| format!("{}: {e}", path.display()))?;
    let seed: [u8; 32] = raw.try_into().map_err(|_| format!("{}: expected 32-byte seed", path.display()))?;
    Ok(SigningKey::from_bytes(&seed))
}

/// Parse a hex-encoded Ed25519 public key (from `<key>.pub` or enrollment data).
pub fn parse_public(hexs: &str) -> Result<VerifyingKey, String> {
    let raw = hex::decode(hexs.trim()).map_err(|e| format!("public key: {e}"))?;
    let arr: [u8; 32] = raw.try_into().map_err(|_| "public key: expected 32 bytes".to_string())?;
    VerifyingKey::from_bytes(&arr).map_err(|e| format!("public key: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn generate_then_load_roundtrip_and_no_overwrite() {
        let dir = tempfile::tempdir().expect("tmp");
        let p = dir.path().join("agent.key");
        let k = generate(&p).expect("gen");
        assert_eq!(load(&p).expect("load").to_bytes(), k.to_bytes());
        assert!(generate(&p).is_err());
        let pubhex = std::fs::read_to_string(public_path(&p)).expect("pub");
        assert_eq!(parse_public(&pubhex).expect("parse"), k.verifying_key());
    }

    #[cfg(unix)]
    #[test]
    fn private_key_is_owner_only() {
        use std::os::unix::fs::PermissionsExt;
        let dir = tempfile::tempdir().expect("tmp");
        let p = dir.path().join("agent.key");
        generate(&p).expect("gen");
        let mode = std::fs::metadata(&p).expect("meta").permissions().mode() & 0o777;
        assert_eq!(mode, 0o600);
    }
}
