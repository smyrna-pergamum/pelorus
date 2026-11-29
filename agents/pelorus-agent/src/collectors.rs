//! Artifact collectors. Each collector returns raw records; OS-specific
//! details stay behind this trait (architecture rule #2: OS adapters).

use serde::Serialize;
use serde_json::Value;
use sysinfo::{ProcessesToUpdate, System};

pub trait Collector {
    /// PELORUS artifact id (shared vocabulary with the Velociraptor mapping).
    fn artifact(&self) -> &'static str;
    fn collect(&self) -> Result<Vec<Value>, String>;
}

#[derive(Debug, Serialize)]
struct ProcessRecord {
    pid: u32,
    ppid: Option<u32>,
    name: String,
    exe: Option<String>,
    cmdline: Vec<String>,
    start_time_unix: u64,
    user_id: Option<String>,
}

pub struct ProcessCollector;

impl Collector for ProcessCollector {
    fn artifact(&self) -> &'static str {
        "running_processes"
    }

    fn collect(&self) -> Result<Vec<Value>, String> {
        let mut sys = System::new();
        sys.refresh_processes(ProcessesToUpdate::All, true);
        let mut records: Vec<ProcessRecord> = sys
            .processes()
            .values()
            .map(|p| ProcessRecord {
                pid: p.pid().as_u32(),
                ppid: p.parent().map(|pp| pp.as_u32()),
                name: p.name().to_string_lossy().into_owned(),
                exe: p.exe().map(|e| e.display().to_string()),
                cmdline: p.cmd().iter().map(|c| c.to_string_lossy().into_owned()).collect(),
                start_time_unix: p.start_time(),
                user_id: p.user_id().map(|u| u.to_string()),
            })
            .collect();
        records.sort_by_key(|r| r.pid);
        records.into_iter().map(|r| serde_json::to_value(r).map_err(|e| e.to_string())).collect()
    }
}

/// Look up a collector by artifact id. Unknown artifacts are refused.
pub fn by_artifact(artifact: &str) -> Option<Box<dyn Collector>> {
    match artifact {
        "running_processes" => Some(Box::new(ProcessCollector)),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn process_collector_sees_this_process() {
        let rows = ProcessCollector.collect().expect("collect");
        let me = std::process::id();
        assert!(rows.iter().any(|r| r["pid"] == me), "own pid {me} must be listed");
    }

    #[test]
    fn unknown_artifact_is_refused() {
        assert!(by_artifact("exec.shell").is_none());
        assert!(by_artifact("running_processes").is_some());
    }
}
