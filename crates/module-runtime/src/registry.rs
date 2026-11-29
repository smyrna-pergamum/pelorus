use crate::manifest::ModuleManifest;
use std::collections::{BTreeMap, BTreeSet, HashSet};
use std::path::Path;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum RegistryError {
    #[error("duplicate module id `{0}`")]
    Duplicate(String),
    #[error("module `{module}` depends on unknown module `{dependency}`")]
    UnknownDependency { module: String, dependency: String },
    #[error(
        "module `{module}` ({module_group:?}) may not depend on `{dependency}` ({dependency_group:?}) — higher layer"
    )]
    LayerViolation {
        module: String,
        module_group: crate::ModuleGroup,
        dependency: String,
        dependency_group: crate::ModuleGroup,
    },
    #[error("circular module dependency: {0}")]
    Cycle(String),
    #[error("invalid module id `{0}` (expected lowercase snake_case)")]
    InvalidId(String),
    #[error("failed to read manifest {path}: {source}")]
    Io { path: String, source: std::io::Error },
    #[error("failed to parse manifest {path}: {source}")]
    Parse { path: String, source: serde_yaml_ng::Error },
}

/// Why a module was not activated for a tenant.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Skipped {
    NotEntitled { entitlement: String },
    MissingDependency { dependency: String },
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Activation {
    /// Activated modules in dependency (start-up) order.
    pub active: Vec<String>,
    pub skipped: BTreeMap<String, Skipped>,
}

impl Activation {
    pub fn is_active(&self, module_id: &str) -> bool {
        self.active.iter().any(|m| m == module_id)
    }
}

/// Validated, immutable module catalog.
#[derive(Debug, Clone)]
pub struct Registry {
    modules: BTreeMap<String, ModuleManifest>,
    /// Topological order (dependencies first).
    order: Vec<String>,
}

impl Registry {
    pub fn new(manifests: Vec<ModuleManifest>) -> Result<Self, RegistryError> {
        let mut modules = BTreeMap::new();
        for m in manifests {
            if !is_valid_id(&m.id) {
                return Err(RegistryError::InvalidId(m.id));
            }
            if modules.contains_key(&m.id) {
                return Err(RegistryError::Duplicate(m.id));
            }
            modules.insert(m.id.clone(), m);
        }
        validate_edges(&modules)?;
        let order = topological_order(&modules)?;
        Ok(Self { modules, order })
    }

    /// Load every `*/module.yaml` below `dir`.
    pub fn load_dir(dir: &Path) -> Result<Self, RegistryError> {
        let io_err = |source| RegistryError::Io { path: dir.display().to_string(), source };
        let mut manifests = Vec::new();
        let mut entries: Vec<_> = std::fs::read_dir(dir).map_err(io_err)?.collect::<Result<_, _>>().map_err(io_err)?;
        entries.sort_by_key(|e| e.path());
        for entry in entries {
            let path = entry.path().join("module.yaml");
            if !path.is_file() {
                continue;
            }
            let shown = path.display().to_string();
            let src =
                std::fs::read_to_string(&path).map_err(|source| RegistryError::Io { path: shown.clone(), source })?;
            let m = ModuleManifest::from_yaml(&src).map_err(|source| RegistryError::Parse { path: shown, source })?;
            manifests.push(m);
        }
        Self::new(manifests)
    }

    pub fn get(&self, id: &str) -> Option<&ModuleManifest> {
        self.modules.get(id)
    }

    pub fn len(&self) -> usize {
        self.modules.len()
    }

    pub fn is_empty(&self) -> bool {
        self.modules.is_empty()
    }

    pub fn start_order(&self) -> &[String] {
        &self.order
    }

    /// Decide which modules run for a tenant holding `entitlements`.
    /// Walks in topological order so a skipped dependency cascades.
    pub fn resolve_activation(&self, entitlements: &HashSet<String>) -> Activation {
        let mut active: Vec<String> = Vec::new();
        let mut skipped = BTreeMap::new();
        for id in &self.order {
            let m = &self.modules[id];
            if let Some(ent) = &m.licensing.entitlement
                && !entitlements.contains(ent)
            {
                skipped.insert(id.clone(), Skipped::NotEntitled { entitlement: ent.clone() });
                continue;
            }
            if let Some(dep) = m.dependencies.required.iter().find(|d| !active.contains(d)) {
                skipped.insert(id.clone(), Skipped::MissingDependency { dependency: dep.clone() });
                continue;
            }
            active.push(id.clone());
        }
        Activation { active, skipped }
    }
}

fn is_valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '_')
        && id.chars().next().is_some_and(|c| c.is_ascii_lowercase())
}

fn validate_edges(modules: &BTreeMap<String, ModuleManifest>) -> Result<(), RegistryError> {
    for m in modules.values() {
        let deps = m.dependencies.required.iter().chain(m.dependencies.optional.iter());
        for dep in deps {
            let Some(target) = modules.get(dep) else {
                return Err(RegistryError::UnknownDependency { module: m.id.clone(), dependency: dep.clone() });
            };
            if target.group > m.group {
                return Err(RegistryError::LayerViolation {
                    module: m.id.clone(),
                    module_group: m.group,
                    dependency: dep.clone(),
                    dependency_group: target.group,
                });
            }
        }
    }
    Ok(())
}

/// Depth-first topological sort over required + optional edges.
fn topological_order(modules: &BTreeMap<String, ModuleManifest>) -> Result<Vec<String>, RegistryError> {
    #[derive(Clone, Copy, PartialEq)]
    enum Mark {
        Visiting,
        Done,
    }
    fn visit(
        id: &str,
        modules: &BTreeMap<String, ModuleManifest>,
        marks: &mut BTreeMap<String, Mark>,
        stack: &mut Vec<String>,
        out: &mut Vec<String>,
    ) -> Result<(), RegistryError> {
        match marks.get(id) {
            Some(Mark::Done) => return Ok(()),
            Some(Mark::Visiting) => {
                let start = stack.iter().position(|s| s == id).unwrap_or(0);
                let mut cycle: Vec<_> = stack[start..].to_vec();
                cycle.push(id.to_string());
                return Err(RegistryError::Cycle(cycle.join(" -> ")));
            }
            None => {}
        }
        marks.insert(id.to_string(), Mark::Visiting);
        stack.push(id.to_string());
        let m = &modules[id];
        let deps: BTreeSet<&String> = m.dependencies.required.iter().chain(m.dependencies.optional.iter()).collect();
        for dep in deps {
            visit(dep, modules, marks, stack, out)?;
        }
        stack.pop();
        marks.insert(id.to_string(), Mark::Done);
        out.push(id.to_string());
        Ok(())
    }

    let mut marks = BTreeMap::new();
    let mut out = Vec::with_capacity(modules.len());
    for id in modules.keys() {
        visit(id, modules, &mut marks, &mut Vec::new(), &mut out)?;
    }
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::manifest::{Dependencies, Licensing, ModuleGroup, Resources};

    fn m(id: &str, group: ModuleGroup, required: &[&str], entitlement: Option<&str>) -> ModuleManifest {
        ModuleManifest {
            id: id.into(),
            name: id.into(),
            version: "0.1.0".into(),
            group,
            description: None,
            dependencies: Dependencies { required: required.iter().map(|s| s.to_string()).collect(), optional: vec![] },
            licensing: Licensing { entitlement: entitlement.map(String::from), editions: vec![] },
            resources: Resources::default(),
            capabilities: vec![],
            integrations: vec![],
        }
    }

    fn catalog() -> Vec<ModuleManifest> {
        vec![
            m("identity", ModuleGroup::Core, &[], None),
            m("case_management", ModuleGroup::Core, &["identity"], None),
            m("evidence_management", ModuleGroup::Dfir, &["case_management"], Some("module.evidence_management")),
            m("memory_forensics", ModuleGroup::Dfir, &["evidence_management"], Some("module.memory_forensics")),
        ]
    }

    #[test]
    fn start_order_puts_dependencies_first() {
        let r = Registry::new(catalog()).expect("valid");
        let pos = |id: &str| r.start_order().iter().position(|x| x == id).expect("present");
        assert!(pos("identity") < pos("case_management"));
        assert!(pos("evidence_management") < pos("memory_forensics"));
    }

    #[test]
    fn rejects_unknown_dependency() {
        let err = Registry::new(vec![m("a", ModuleGroup::Core, &["ghost"], None)]).unwrap_err();
        assert!(matches!(err, RegistryError::UnknownDependency { .. }));
    }

    #[test]
    fn rejects_cycles() {
        let err = Registry::new(vec![m("a", ModuleGroup::Core, &["b"], None), m("b", ModuleGroup::Core, &["a"], None)])
            .unwrap_err();
        assert!(matches!(err, RegistryError::Cycle(_)), "{err}");
    }

    #[test]
    fn core_may_not_depend_on_dfir() {
        let err = Registry::new(vec![
            m("detection", ModuleGroup::Intelligence, &[], None),
            m("case_management", ModuleGroup::Core, &["detection"], None),
        ])
        .unwrap_err();
        assert!(matches!(err, RegistryError::LayerViolation { .. }));
    }

    #[test]
    fn rejects_duplicates_and_bad_ids() {
        assert!(matches!(
            Registry::new(vec![m("a", ModuleGroup::Core, &[], None), m("a", ModuleGroup::Core, &[], None)]),
            Err(RegistryError::Duplicate(_))
        ));
        assert!(matches!(
            Registry::new(vec![m("Bad-Id", ModuleGroup::Core, &[], None)]),
            Err(RegistryError::InvalidId(_))
        ));
    }

    #[test]
    fn activation_skips_unentitled_and_cascades() {
        let r = Registry::new(catalog()).expect("valid");
        // Licensed for memory forensics but NOT for its dependency.
        let ents: HashSet<String> = ["module.memory_forensics".to_string()].into();
        let act = r.resolve_activation(&ents);
        assert!(act.is_active("case_management"));
        assert!(!act.is_active("evidence_management"));
        assert_eq!(
            act.skipped.get("memory_forensics"),
            Some(&Skipped::MissingDependency { dependency: "evidence_management".into() })
        );
    }

    #[test]
    fn activation_with_full_license() {
        let r = Registry::new(catalog()).expect("valid");
        let ents: HashSet<String> =
            ["module.memory_forensics", "module.evidence_management"].iter().map(|s| s.to_string()).collect();
        assert_eq!(r.resolve_activation(&ents).active.len(), 4);
    }

    #[test]
    fn repository_catalog_is_valid() {
        let dir = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../modules");
        let r = Registry::load_dir(&dir).expect("modules/*/module.yaml must form a valid catalog");
        assert!(r.len() >= 10, "expected the full module catalog, got {}", r.len());
        // Core edition (no entitlements) must still boot the core modules.
        let act = r.resolve_activation(&HashSet::new());
        for core in ["identity_access", "tenant_management", "case_management", "audit"] {
            assert!(act.is_active(core), "core module {core} must activate without a license");
        }
    }
}
