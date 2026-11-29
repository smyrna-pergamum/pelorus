use std::net::SocketAddr;
use std::path::PathBuf;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum ConfigError {
    #[error("environment variable {0} is required")]
    Missing(&'static str),
    #[error("environment variable {name} is invalid: {reason}")]
    Invalid { name: &'static str, reason: String },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Environment {
    Development,
    Production,
}

/// Runtime configuration, read from environment only (12-factor). Secrets
/// are referenced by file path so they can come from Docker/K8s secrets.
#[derive(Debug, Clone)]
pub struct Config {
    pub environment: Environment,
    pub bind: SocketAddr,
    /// Runtime connection — must be the restricted, non-owner `pelorus_app` role.
    pub database_url: Option<String>,
    /// Owner connection used only to run migrations (optional; defaults to `database_url`).
    pub migration_database_url: Option<String>,
    pub modules_dir: PathBuf,
    pub license_file: Option<PathBuf>,
    pub license_public_key_b64: Option<String>,
    pub license_key_id: String,
    /// Identity of this deployment; licenses are bound to it.
    pub installation_id: Option<uuid::Uuid>,
    /// Development-only static bearer tokens file (JSON). Replaced by OIDC (CT-011).
    pub dev_tokens_file: Option<PathBuf>,
}

impl Config {
    pub fn from_env() -> Result<Self, ConfigError> {
        Self::from_lookup(|k| std::env::var(k).ok())
    }

    pub fn from_lookup(get: impl Fn(&str) -> Option<String>) -> Result<Self, ConfigError> {
        let environment = match get("PELORUS_ENV").as_deref() {
            // Explicit choice required: never fail open into development mode.
            None => return Err(ConfigError::Missing("PELORUS_ENV")),
            Some("development") => Environment::Development,
            Some("production") => Environment::Production,
            Some(other) => {
                return Err(ConfigError::Invalid { name: "PELORUS_ENV", reason: format!("unknown value `{other}`") });
            }
        };
        let bind = get("PELORUS_BIND").unwrap_or_else(|| "127.0.0.1:8080".into()).parse().map_err(
            |e: std::net::AddrParseError| ConfigError::Invalid { name: "PELORUS_BIND", reason: e.to_string() },
        )?;
        let cfg = Self {
            environment,
            bind,
            database_url: get("DATABASE_URL"),
            migration_database_url: get("DATABASE_MIGRATION_URL"),
            modules_dir: get("PELORUS_MODULES_DIR").map(PathBuf::from).unwrap_or_else(|| PathBuf::from("modules")),
            license_file: get("PELORUS_LICENSE_FILE").map(PathBuf::from),
            license_public_key_b64: get("PELORUS_LICENSE_PUBKEY"),
            license_key_id: get("PELORUS_LICENSE_KEY_ID").unwrap_or_else(|| "pelorus-vendor-2026".into()),
            dev_tokens_file: get("PELORUS_DEV_TOKENS_FILE").map(PathBuf::from),
            installation_id: get("PELORUS_INSTALLATION_ID").map(|v| v.parse()).transpose().map_err(
                |e: uuid::Error| ConfigError::Invalid { name: "PELORUS_INSTALLATION_ID", reason: e.to_string() },
            )?,
        };
        cfg.validate()
    }

    fn validate(self) -> Result<Self, ConfigError> {
        if self.environment == Environment::Production {
            if self.database_url.is_none() {
                return Err(ConfigError::Missing("DATABASE_URL"));
            }
            if self.dev_tokens_file.is_some() {
                return Err(ConfigError::Invalid {
                    name: "PELORUS_DEV_TOKENS_FILE",
                    reason: "static dev tokens are forbidden in production".into(),
                });
            }
        }
        if self.license_file.is_some() && self.license_public_key_b64.is_none() {
            return Err(ConfigError::Missing("PELORUS_LICENSE_PUBKEY"));
        }
        if self.license_file.is_some() && self.installation_id.is_none() {
            return Err(ConfigError::Missing("PELORUS_INSTALLATION_ID"));
        }
        Ok(self)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn cfg(pairs: &[(&str, &str)]) -> Result<Config, ConfigError> {
        let m: HashMap<String, String> = pairs.iter().map(|(k, v)| (k.to_string(), v.to_string())).collect();
        Config::from_lookup(|k| m.get(k).cloned())
    }

    #[test]
    fn environment_must_be_explicit() {
        assert!(matches!(cfg(&[]), Err(ConfigError::Missing("PELORUS_ENV"))));
    }

    #[test]
    fn development_defaults() {
        let c = cfg(&[("PELORUS_ENV", "development")]).expect("defaults");
        assert_eq!(c.environment, Environment::Development);
        assert_eq!(c.bind.port(), 8080);
    }

    #[test]
    fn production_requires_database_and_forbids_dev_tokens() {
        assert!(matches!(cfg(&[("PELORUS_ENV", "production")]), Err(ConfigError::Missing("DATABASE_URL"))));
        let r = cfg(&[
            ("PELORUS_ENV", "production"),
            ("DATABASE_URL", "postgres://x"),
            ("PELORUS_DEV_TOKENS_FILE", "t.json"),
        ]);
        assert!(matches!(r, Err(ConfigError::Invalid { .. })));
    }

    #[test]
    fn license_requires_public_key_and_installation_id() {
        let dev = ("PELORUS_ENV", "development");
        assert!(matches!(
            cfg(&[dev, ("PELORUS_LICENSE_FILE", "l.json")]),
            Err(ConfigError::Missing("PELORUS_LICENSE_PUBKEY"))
        ));
        assert!(matches!(
            cfg(&[dev, ("PELORUS_LICENSE_FILE", "l.json"), ("PELORUS_LICENSE_PUBKEY", "x")]),
            Err(ConfigError::Missing("PELORUS_INSTALLATION_ID"))
        ));
    }
}
