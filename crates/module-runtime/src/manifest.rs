use serde::{Deserialize, Serialize};

/// Organisational group. The ordering encodes the layering rule:
/// a module may only depend on modules in the same or a *lower* group.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum ModuleGroup {
    Core,
    Dfir,
    Intelligence,
    Enterprise,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Dependencies {
    #[serde(default)]
    pub required: Vec<String>,
    #[serde(default)]
    pub optional: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Licensing {
    /// Entitlement key that must be present in the tenant license,
    /// e.g. `module.memory_forensics`. `None` = always available (core).
    pub entitlement: Option<String>,
    /// Commercial editions that include the module by default.
    #[serde(default)]
    pub editions: Vec<String>,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Resources {
    pub worker_type: Option<String>,
    #[serde(default)]
    pub minimum_memory_gb: u32,
    #[serde(default)]
    pub gpu_required: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ModuleManifest {
    pub id: String,
    pub name: String,
    pub version: String,
    pub group: ModuleGroup,
    #[serde(default)]
    pub description: Option<String>,
    #[serde(default)]
    pub dependencies: Dependencies,
    pub licensing: Licensing,
    #[serde(default)]
    pub resources: Resources,
    #[serde(default)]
    pub capabilities: Vec<String>,
    /// Open-source engines this module integrates (by integration id).
    #[serde(default)]
    pub integrations: Vec<String>,
}

impl ModuleManifest {
    pub fn from_yaml(src: &str) -> Result<Self, serde_yaml_ng::Error> {
        serde_yaml_ng::from_str(src)
    }
}
