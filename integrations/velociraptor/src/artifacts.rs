//! PELORUS artifact vocabulary → Velociraptor built-in artifact names.
//!
//! Only artifact *names* are referenced (facts about the public artifact
//! exchange), no artifact source is copied. Names must be verified against
//! the target server's artifact repository during deployment (CT-032).

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum TargetOs {
    Windows,
    Linux,
    Macos,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ArtifactMapping {
    pub pelorus_artifact: &'static str,
    pub os: TargetOs,
    pub velociraptor_artifact: &'static str,
}

const MAP: &[ArtifactMapping] = &[
    m("system_info", TargetOs::Windows, "Generic.Client.Info"),
    m("system_info", TargetOs::Linux, "Generic.Client.Info"),
    m("system_info", TargetOs::Macos, "Generic.Client.Info"),
    m("running_processes", TargetOs::Windows, "Windows.System.Pslist"),
    m("running_processes", TargetOs::Linux, "Linux.Sys.Pslist"),
    m("running_processes", TargetOs::Macos, "Generic.System.Pstree"),
    m("network_connections", TargetOs::Windows, "Windows.Network.Netstat"),
    m("network_connections", TargetOs::Linux, "Linux.Network.Netstat"),
    m("network_connections", TargetOs::Macos, "MacOS.Network.Netstat"),
    m("logged_in_users", TargetOs::Windows, "Windows.Sys.Users"),
    m("logged_in_users", TargetOs::Linux, "Linux.Sys.Users"),
    m("logged_in_users", TargetOs::Macos, "MacOS.Sys.Users"),
    m("services", TargetOs::Windows, "Windows.System.Services"),
    m("services", TargetOs::Linux, "Linux.Sys.Services"),
    m("scheduled_tasks", TargetOs::Windows, "Windows.System.TaskScheduler"),
    m("scheduled_tasks", TargetOs::Linux, "Linux.Sys.Crontab"),
    m("autoruns", TargetOs::Windows, "Windows.Sys.StartupItems"),
    m("autoruns", TargetOs::Macos, "MacOS.System.LaunchAgents"),
    m("registry_persistence", TargetOs::Windows, "Windows.Persistence.PermanentWMIEvents"),
    m("event_logs", TargetOs::Windows, "Windows.KapeFiles.Targets"),
    m("auth_logs", TargetOs::Linux, "Linux.Sys.LastUserLogin"),
];

const fn m(pelorus_artifact: &'static str, os: TargetOs, velociraptor_artifact: &'static str) -> ArtifactMapping {
    ArtifactMapping { pelorus_artifact, os, velociraptor_artifact }
}

pub fn map_artifact(pelorus_artifact: &str, os: TargetOs) -> Option<ArtifactMapping> {
    MAP.iter().copied().find(|x| x.pelorus_artifact == pelorus_artifact && x.os == os)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::ArtifactName;

    #[test]
    fn basic_triage_is_covered_on_all_platforms() {
        for os in [TargetOs::Windows, TargetOs::Linux, TargetOs::Macos] {
            for a in ["system_info", "running_processes", "network_connections", "logged_in_users"] {
                assert!(map_artifact(a, os).is_some(), "{a} on {os:?}");
            }
        }
    }

    #[test]
    fn all_mapped_names_pass_validation() {
        for x in MAP {
            assert!(ArtifactName::new(x.velociraptor_artifact).is_ok(), "{}", x.velociraptor_artifact);
        }
    }
}
