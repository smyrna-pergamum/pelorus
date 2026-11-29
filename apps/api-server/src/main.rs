use pelorus_api::auth::TokenVerifier;
use pelorus_api::config::{Config, Environment};
use pelorus_api::modules::LicenseSource;
use pelorus_api::store::{PgStore, Store};
use pelorus_api::{AppState, build_router};
use pelorus_licensing::TrustStore;
use pelorus_module_runtime::Registry;
use std::process::ExitCode;
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> ExitCode {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info,tower_http=info")))
        .json()
        .init();
    match run().await {
        Ok(()) => ExitCode::SUCCESS,
        Err(e) => {
            tracing::error!(error = %e, "pelorus-api failed to start");
            ExitCode::FAILURE
        }
    }
}

async fn run() -> Result<(), String> {
    let cfg = Config::from_env().map_err(|e| e.to_string())?;

    let registry = Registry::load_dir(&cfg.modules_dir).map_err(|e| e.to_string())?;
    let trust = cfg
        .license_public_key_b64
        .as_deref()
        .map(|k| TrustStore::from_base64(&cfg.license_key_id, k))
        .transpose()
        .map_err(|e| format!("license public key: {e}"))?;
    let license_source = LicenseSource { file: cfg.license_file.clone(), trust, installation_id: cfg.installation_id };

    let store = match &cfg.database_url {
        Some(url) => {
            // Migrations run as the schema owner; the API itself connects as a
            // restricted role (no superuser, no BYPASSRLS, no DDL) — see migrations/…_roles.sql.
            let owner_url = cfg.migration_database_url.as_deref().unwrap_or(url);
            let owner = PgStore::connect(owner_url).await.map_err(|e| format!("database (migration): {e}"))?;
            owner.migrate().await.map_err(|e| e.to_string())?;
            drop(owner);
            if cfg.migration_database_url.is_none() {
                tracing::warn!(
                    "DATABASE_MIGRATION_URL not set — API uses the migration role at runtime; use the restricted pelorus_app role outside development"
                );
            }
            let pg = PgStore::connect(url).await.map_err(|e| format!("database: {e}"))?;
            Store::Postgres(pg)
        }
        None => {
            tracing::warn!("DATABASE_URL not set — using in-memory store (development only, data is lost on exit)");
            Store::memory()
        }
    };

    let tokens = match &cfg.dev_tokens_file {
        Some(path) if cfg.environment == Environment::Development => TokenVerifier::from_file(path)?,
        _ => {
            tracing::warn!("no authentication provider configured; all API requests will be rejected (OIDC: CT-011)");
            TokenVerifier::default()
        }
    };

    let state = AppState::new(store, tokens, registry, license_source);
    let lic = state.licensed();
    tracing::info!(edition = %lic.summary.edition, license = %lic.summary.state, active = ?lic.activation.active, "modules resolved");

    // Re-evaluate the license hourly so expiry / renewal apply without a restart.
    let refresher = state.clone();
    tokio::spawn(async move {
        let mut tick = tokio::time::interval(std::time::Duration::from_secs(3600));
        tick.tick().await;
        loop {
            tick.tick().await;
            refresher.refresh_license();
        }
    });

    let listener = tokio::net::TcpListener::bind(cfg.bind).await.map_err(|e| format!("bind {}: {e}", cfg.bind))?;
    tracing::info!(addr = %cfg.bind, "pelorus-api listening");
    axum::serve(listener, build_router(state))
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
            tracing::info!("shutdown requested");
        })
        .await
        .map_err(|e| e.to_string())
}
