//! License → module activation.
//!
//! The license is re-evaluated periodically (see `main.rs`), so expiry takes
//! effect without a restart. Any license problem — missing, unreadable, forged,
//! bound to another installation, expired — degrades to the CORE edition: the
//! platform always boots and data stays readable; it never refuses to start.

use chrono::{DateTime, Utc};
use pelorus_licensing::{Entitlements, LicenseState, SignedLicense, TrustStore};
use pelorus_module_runtime::{Activation, Registry};
use std::collections::HashSet;
use std::path::PathBuf;
use uuid::Uuid;

#[derive(Debug, Clone)]
pub struct LicenseSummary {
    pub edition: String,
    pub customer: String,
    pub state: String,
    pub valid_until: Option<DateTime<Utc>>,
}

/// Activation result at one point in time.
#[derive(Debug, Clone)]
pub struct Licensed {
    pub activation: Activation,
    pub summary: LicenseSummary,
}

/// Where and how to evaluate the license.
#[derive(Debug, Clone, Default)]
pub struct LicenseSource {
    pub file: Option<PathBuf>,
    pub trust: Option<TrustStore>,
    /// Identity of this deployment. Licenses must be issued for it.
    pub installation_id: Option<Uuid>,
}

fn core_only(registry: &Registry, state: String) -> Licensed {
    Licensed {
        activation: registry.resolve_activation(&HashSet::new()),
        summary: LicenseSummary { edition: "core".into(), customer: "unlicensed".into(), state, valid_until: None },
    }
}

fn load(source: &LicenseSource, now: DateTime<Utc>) -> Result<(SignedLicense, LicenseState), String> {
    let (Some(path), Some(trust), Some(installation)) = (&source.file, &source.trust, source.installation_id) else {
        return Err("none".into());
    };
    let src = std::fs::read_to_string(path).map_err(|e| format!("unreadable license {}: {e}", path.display()))?;
    let signed: SignedLicense = serde_json::from_str(&src).map_err(|e| format!("malformed license: {e}"))?;
    let state = trust.verify(&signed, installation, now).map_err(|e| e.to_string())?;
    Ok((signed, state))
}

/// Evaluate the license now. Never fails: problems fall back to CORE.
pub fn evaluate(registry: &Registry, source: &LicenseSource, now: DateTime<Utc>) -> Licensed {
    match load(source, now) {
        Err(reason) => {
            if reason != "none" {
                tracing::error!(%reason, "license rejected — falling back to CORE edition");
            }
            core_only(registry, if reason == "none" { reason } else { format!("invalid: {reason}") })
        }
        Ok((signed, state)) => {
            let lic = &signed.license;
            Licensed {
                activation: registry.resolve_activation(&Entitlements::new(lic).as_set()),
                summary: LicenseSummary {
                    edition: format!("{:?}", lic.edition).to_lowercase(),
                    customer: lic.customer.clone(),
                    state: match state {
                        LicenseState::Valid => "valid".into(),
                        LicenseState::Grace { days_left } => format!("grace ({days_left} days left)"),
                    },
                    valid_until: Some(lic.valid_until),
                },
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::Duration;
    use ed25519_dalek::SigningKey;
    use pelorus_licensing::{Edition, License};
    use std::io::Write;
    use std::path::Path;

    fn registry() -> Registry {
        Registry::load_dir(&Path::new(env!("CARGO_MANIFEST_DIR")).join("../../modules")).expect("catalog")
    }

    fn write_license(installation: Uuid, valid_days: i64) -> (tempfile::NamedTempFile, TrustStore) {
        let key = SigningKey::from_bytes(&[11u8; 32]);
        let now = Utc::now();
        let lic = License {
            license_id: Uuid::new_v4(),
            edition: Edition::Enterprise,
            installation_id: installation,
            customer: "ACME".into(),
            entitlements: ["module.collection", "module.evidence_management"].iter().map(|s| s.to_string()).collect(),
            limits: Default::default(),
            issued_at: now - Duration::days(400),
            valid_until: now + Duration::days(valid_days),
            grace_days: 7,
        };
        let signed = lic.sign("k", &key).expect("sign");
        let mut f = tempfile::NamedTempFile::new().expect("tmp");
        f.write_all(serde_json::to_string(&signed).expect("json").as_bytes()).expect("write");
        (f, TrustStore::default().with_key("k", key.verifying_key()))
    }

    #[test]
    fn license_for_this_installation_activates_modules() {
        let me = Uuid::new_v4();
        let (f, trust) = write_license(me, 30);
        let src = LicenseSource { file: Some(f.path().into()), trust: Some(trust), installation_id: Some(me) };
        let l = evaluate(&registry(), &src, Utc::now());
        assert_eq!(l.summary.state, "valid");
        assert!(l.activation.is_active("evidence_management"));
    }

    #[test]
    fn license_of_another_installation_falls_back_to_core() {
        let (f, trust) = write_license(Uuid::new_v4(), 30);
        let src =
            LicenseSource { file: Some(f.path().into()), trust: Some(trust), installation_id: Some(Uuid::new_v4()) };
        let l = evaluate(&registry(), &src, Utc::now());
        assert!(l.summary.state.starts_with("invalid"), "{}", l.summary.state);
        assert!(!l.activation.is_active("evidence_management"));
        assert!(l.activation.is_active("case_management"), "core still boots");
    }

    #[test]
    fn expired_license_degrades_instead_of_failing() {
        let me = Uuid::new_v4();
        let (f, trust) = write_license(me, 30);
        let src = LicenseSource { file: Some(f.path().into()), trust: Some(trust), installation_id: Some(me) };
        let later = Utc::now() + Duration::days(60);
        let l = evaluate(&registry(), &src, later);
        assert_eq!(l.summary.state, "invalid: license expired");
        assert!(l.activation.is_active("audit"));
        assert!(!l.activation.is_active("collection"));
    }
}
