//! Signed offline licenses and module entitlements (DESIGN §CORE-06, §9.3).
//!
//! * Licenses are signed with Ed25519 by the vendor key; the platform only
//!   holds public keys, so a customer cannot mint licenses.
//! * The signature covers the canonical JSON encoding of [`License`]
//!   (struct field order + `BTreeMap`/sorted vectors ⇒ deterministic bytes).
//! * Entitlements are checked **server-side** on every protected operation;
//!   the UI only mirrors what the backend reports.
//! * Expiry never deletes data: an expired module becomes read-only, it does
//!   not lose evidence, cases or audit history (enforced by callers).

use base64::Engine;
use base64::engine::general_purpose::STANDARD as B64;
use chrono::{DateTime, Duration, Utc};
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier, VerifyingKey};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use thiserror::Error;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Edition {
    Core,
    Professional,
    Enterprise,
    Custom,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct License {
    pub license_id: Uuid,
    pub edition: Edition,
    /// Deployment this license is bound to (`PELORUS_INSTALLATION_ID`), never read
    /// from the license itself when verifying.
    pub installation_id: Uuid,
    pub customer: String,
    /// Entitlement keys, e.g. `module.memory_forensics`. Sorted set ⇒ canonical.
    pub entitlements: BTreeSet<String>,
    /// Numeric limits, e.g. `endpoints`, `users`, `storage_gb`, `workers`.
    pub limits: BTreeMap<String, u64>,
    pub issued_at: DateTime<Utc>,
    pub valid_until: DateTime<Utc>,
    /// Days after `valid_until` during which the license is still honoured.
    pub grace_days: u32,
}

impl License {
    fn canonical_bytes(&self) -> Result<Vec<u8>, LicenseError> {
        serde_json::to_vec(self).map_err(|e| LicenseError::Encoding(e.to_string()))
    }

    pub fn sign(&self, key_id: &str, key: &SigningKey) -> Result<SignedLicense, LicenseError> {
        let sig = key.sign(&self.canonical_bytes()?);
        Ok(SignedLicense { license: self.clone(), key_id: key_id.to_string(), signature: B64.encode(sig.to_bytes()) })
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct SignedLicense {
    pub license: License,
    pub key_id: String,
    /// Base64 Ed25519 signature over the canonical license JSON.
    pub signature: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LicenseState {
    Valid,
    /// Past `valid_until` but within the grace period.
    Grace {
        days_left: i64,
    },
}

#[derive(Debug, Error, PartialEq, Eq)]
pub enum LicenseError {
    #[error("unknown license signing key `{0}`")]
    UnknownKey(String),
    #[error("license signature is invalid")]
    BadSignature,
    #[error("license is issued for another installation")]
    InstallationMismatch,
    #[error("license is not yet valid")]
    NotYetValid,
    #[error("license expired")]
    Expired,
    #[error("license encoding failed: {0}")]
    Encoding(String),
    #[error("module entitlement `{0}` is not licensed")]
    NotEntitled(String),
    #[error("limit `{limit}` exceeded: {requested} > {allowed}")]
    LimitExceeded { limit: String, requested: u64, allowed: u64 },
}

/// Trusted vendor public keys, by key id (supports key rotation).
#[derive(Debug, Clone, Default)]
pub struct TrustStore {
    keys: BTreeMap<String, VerifyingKey>,
}

impl TrustStore {
    pub fn with_key(mut self, key_id: impl Into<String>, key: VerifyingKey) -> Self {
        self.keys.insert(key_id.into(), key);
        self
    }

    pub fn from_base64(key_id: &str, public_key_b64: &str) -> Result<Self, LicenseError> {
        let raw = B64.decode(public_key_b64).map_err(|_| LicenseError::BadSignature)?;
        let arr: [u8; 32] = raw.try_into().map_err(|_| LicenseError::BadSignature)?;
        let key = VerifyingKey::from_bytes(&arr).map_err(|_| LicenseError::BadSignature)?;
        Ok(Self::default().with_key(key_id, key))
    }

    /// Verify signature, installation binding and validity window.
    pub fn verify(
        &self,
        signed: &SignedLicense,
        installation_id: Uuid,
        now: DateTime<Utc>,
    ) -> Result<LicenseState, LicenseError> {
        let key = self.keys.get(&signed.key_id).ok_or_else(|| LicenseError::UnknownKey(signed.key_id.clone()))?;
        let raw = B64.decode(&signed.signature).map_err(|_| LicenseError::BadSignature)?;
        let sig = Signature::from_slice(&raw).map_err(|_| LicenseError::BadSignature)?;
        key.verify(&signed.license.canonical_bytes()?, &sig).map_err(|_| LicenseError::BadSignature)?;

        let lic = &signed.license;
        if lic.installation_id != installation_id {
            return Err(LicenseError::InstallationMismatch);
        }
        if now < lic.issued_at {
            return Err(LicenseError::NotYetValid);
        }
        if now <= lic.valid_until {
            return Ok(LicenseState::Valid);
        }
        let grace_end = lic.valid_until + Duration::days(i64::from(lic.grace_days));
        if now <= grace_end {
            return Ok(LicenseState::Grace { days_left: (grace_end - now).num_days() });
        }
        Err(LicenseError::Expired)
    }
}

/// Entitlement checks against an already-verified license.
#[derive(Debug, Clone)]
pub struct Entitlements<'a> {
    license: &'a License,
}

impl<'a> Entitlements<'a> {
    pub fn new(license: &'a License) -> Self {
        Self { license }
    }

    pub fn require(&self, entitlement: &str) -> Result<(), LicenseError> {
        if self.license.entitlements.contains(entitlement) {
            Ok(())
        } else {
            Err(LicenseError::NotEntitled(entitlement.to_string()))
        }
    }

    /// Check that `requested` stays within the named limit. Absent limit = unlimited.
    pub fn within_limit(&self, limit: &str, requested: u64) -> Result<(), LicenseError> {
        match self.license.limits.get(limit) {
            Some(&allowed) if requested > allowed => {
                Err(LicenseError::LimitExceeded { limit: limit.to_string(), requested, allowed })
            }
            _ => Ok(()),
        }
    }

    pub fn as_set(&self) -> std::collections::HashSet<String> {
        self.license.entitlements.iter().cloned().collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn key() -> SigningKey {
        SigningKey::from_bytes(&[7u8; 32])
    }

    fn license(tenant: Uuid) -> License {
        let now = Utc::now();
        License {
            license_id: Uuid::new_v4(),
            edition: Edition::Professional,
            installation_id: tenant,
            customer: "ACME".into(),
            entitlements: ["module.collection", "module.detection"].iter().map(|s| s.to_string()).collect(),
            limits: [("endpoints".to_string(), 100)].into(),
            issued_at: now - Duration::days(1),
            valid_until: now + Duration::days(30),
            grace_days: 14,
        }
    }

    fn store() -> TrustStore {
        TrustStore::default().with_key("vendor-2026", key().verifying_key())
    }

    #[test]
    fn valid_license_verifies() {
        let t = Uuid::new_v4();
        let signed = license(t).sign("vendor-2026", &key()).expect("sign");
        assert_eq!(store().verify(&signed, t, Utc::now()), Ok(LicenseState::Valid));
    }

    #[test]
    fn tampered_entitlements_fail_signature() {
        let t = Uuid::new_v4();
        let mut signed = license(t).sign("vendor-2026", &key()).expect("sign");
        signed.license.entitlements.insert("module.ai_investigation".into());
        assert_eq!(store().verify(&signed, t, Utc::now()), Err(LicenseError::BadSignature));
    }

    #[test]
    fn foreign_key_is_rejected() {
        let t = Uuid::new_v4();
        let forged = license(t).sign("vendor-2026", &SigningKey::from_bytes(&[9u8; 32])).expect("sign");
        assert_eq!(store().verify(&forged, t, Utc::now()), Err(LicenseError::BadSignature));
        let unknown = license(t).sign("other", &key()).expect("sign");
        assert!(matches!(store().verify(&unknown, t, Utc::now()), Err(LicenseError::UnknownKey(_))));
    }

    #[test]
    fn tenant_binding_enforced() {
        let signed = license(Uuid::new_v4()).sign("vendor-2026", &key()).expect("sign");
        assert_eq!(store().verify(&signed, Uuid::new_v4(), Utc::now()), Err(LicenseError::InstallationMismatch));
    }

    #[test]
    fn grace_period_then_expiry() {
        let t = Uuid::new_v4();
        let lic = license(t);
        let signed = lic.sign("vendor-2026", &key()).expect("sign");
        let in_grace = lic.valid_until + Duration::days(3);
        assert!(matches!(store().verify(&signed, t, in_grace), Ok(LicenseState::Grace { .. })));
        let after = lic.valid_until + Duration::days(15);
        assert_eq!(store().verify(&signed, t, after), Err(LicenseError::Expired));
    }

    #[test]
    fn entitlement_and_limits() {
        let lic = license(Uuid::new_v4());
        let e = Entitlements::new(&lic);
        assert!(e.require("module.detection").is_ok());
        assert!(matches!(e.require("module.memory_forensics"), Err(LicenseError::NotEntitled(_))));
        assert!(e.within_limit("endpoints", 100).is_ok());
        assert!(matches!(e.within_limit("endpoints", 101), Err(LicenseError::LimitExceeded { .. })));
        assert!(e.within_limit("users", 10_000).is_ok());
    }

    #[test]
    fn signed_license_json_roundtrip_still_verifies() {
        let t = Uuid::new_v4();
        let signed = license(t).sign("vendor-2026", &key()).expect("sign");
        let json = serde_json::to_string(&signed).expect("ser");
        let back: SignedLicense = serde_json::from_str(&json).expect("de");
        assert_eq!(store().verify(&back, t, Utc::now()), Ok(LicenseState::Valid));
    }
}
