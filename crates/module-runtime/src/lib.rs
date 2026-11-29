//! Module runtime: the backbone of PELORUS' "one platform, sellable modules"
//! design (DESIGN §2, §9).
//!
//! * Every module ships a `module.yaml` manifest.
//! * The [`Registry`] validates the whole catalog at startup: unknown
//!   dependencies, circular dependencies and layering violations (a core
//!   module may never depend on a DFIR / intelligence module) are rejected.
//! * [`Registry::resolve_activation`] decides which modules may run for a
//!   tenant, given the entitlements in its license. A module whose required
//!   dependency is not entitled is *not* activated — the platform still boots.

mod manifest;
mod registry;

pub use manifest::{Dependencies, Licensing, ModuleGroup, ModuleManifest, Resources};
pub use registry::{Activation, Registry, RegistryError, Skipped};
