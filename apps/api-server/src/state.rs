use crate::auth::TokenVerifier;
use crate::error::ApiError;
use crate::modules::{LicenseSource, Licensed, evaluate};
use crate::store::Store;
use pelorus_module_runtime::Registry;
use std::sync::{Arc, RwLock};

#[derive(Clone)]
pub struct AppState {
    pub store: Store,
    pub tokens: Arc<TokenVerifier>,
    pub registry: Arc<Registry>,
    pub license_source: Arc<LicenseSource>,
    licensed: Arc<RwLock<Arc<Licensed>>>,
}

impl AppState {
    pub fn new(store: Store, tokens: TokenVerifier, registry: Registry, license_source: LicenseSource) -> Self {
        let licensed = evaluate(&registry, &license_source, chrono::Utc::now());
        Self {
            store,
            tokens: Arc::new(tokens),
            registry: Arc::new(registry),
            license_source: Arc::new(license_source),
            licensed: Arc::new(RwLock::new(Arc::new(licensed))),
        }
    }

    /// Current license evaluation (cheap clone of an `Arc`).
    pub fn licensed(&self) -> Arc<Licensed> {
        match self.licensed.read() {
            Ok(g) => Arc::clone(&g),
            Err(poisoned) => Arc::clone(&poisoned.into_inner()),
        }
    }

    /// Re-evaluate the license (called periodically by the server).
    pub fn refresh_license(&self) {
        let next = Arc::new(evaluate(&self.registry, &self.license_source, chrono::Utc::now()));
        match self.licensed.write() {
            Ok(mut g) => *g = next,
            Err(poisoned) => *poisoned.into_inner() = next,
        }
    }

    /// Server-side entitlement gate. Hiding a UI element is not authorization.
    pub fn require_module(&self, module: &'static str) -> Result<(), ApiError> {
        if self.licensed().activation.is_active(module) { Ok(()) } else { Err(ApiError::ModuleInactive(module)) }
    }
}
