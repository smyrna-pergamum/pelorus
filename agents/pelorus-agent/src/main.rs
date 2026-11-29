use clap::{Parser, Subcommand};
use pelorus_agent::{collectors, keys, package};
use pelorus_domain::{CaseId, EndpointId, TenantId};
use pelorus_evidence::SignedManifest;
use std::path::PathBuf;
use std::process::ExitCode;

#[derive(Parser)]
#[command(name = "pelorus-agent", version, about = "PELORUS endpoint agent")]
struct Cli {
    #[command(subcommand)]
    cmd: Cmd,
}

#[derive(Subcommand)]
enum Cmd {
    /// Create a new evidence-signing key (refuses to overwrite).
    Keygen {
        #[arg(long)]
        key: PathBuf,
    },
    /// Collect one artifact into a JSONL evidence file plus signed manifest.
    Collect {
        #[arg(long)]
        artifact: String,
        #[arg(long)]
        tenant: TenantId,
        #[arg(long)]
        case: CaseId,
        #[arg(long)]
        endpoint: EndpointId,
        #[arg(long)]
        key: PathBuf,
        #[arg(long, default_value = "agent-local")]
        key_id: String,
        #[arg(long, default_value = ".")]
        out: PathBuf,
    },
    /// Verify an evidence file against its signed manifest using the
    /// collector's PUBLIC key and the key id you expect (never the private seed).
    Verify {
        #[arg(long)]
        manifest: PathBuf,
        #[arg(long)]
        evidence: PathBuf,
        /// Hex public key, or a path to a `.pub` file.
        #[arg(long)]
        public_key: String,
        /// Key id the manifest must have been signed with.
        #[arg(long)]
        key_id: String,
    },
}

fn run(cli: Cli) -> Result<String, String> {
    match cli.cmd {
        Cmd::Keygen { key } => {
            let k = keys::generate(&key)?;
            Ok(format!(
                "public key (hex): {}
written: {}",
                hex::encode(k.verifying_key().to_bytes()),
                keys::public_path(&key).display()
            ))
        }
        Cmd::Collect { artifact, tenant, case, endpoint, key, key_id, out } => {
            let collector =
                collectors::by_artifact(&artifact).ok_or_else(|| format!("unsupported artifact `{artifact}`"))?;
            let records = collector.collect()?;
            let key = keys::load(&key)?;
            let pkg = package::write(
                &package::PackageRequest {
                    tenant_id: tenant,
                    case_id: case,
                    endpoint_id: endpoint,
                    artifact: collector.artifact(),
                    out_dir: &out,
                    key_id: &key_id,
                    key: &key,
                },
                &records,
            )?;
            Ok(format!(
                "{} records\nevidence: {}\nmanifest: {}\nsha256: {}",
                records.len(),
                pkg.evidence_path.display(),
                pkg.manifest_path.display(),
                pkg.manifest.manifest.digest
            ))
        }
        Cmd::Verify { manifest, evidence, public_key, key_id } => {
            let m: SignedManifest = serde_json::from_slice(&std::fs::read(&manifest).map_err(|e| e.to_string())?)
                .map_err(|e| format!("manifest: {e}"))?;
            let pk_text = match std::fs::read_to_string(&public_key) {
                Ok(text) => text,
                Err(_) => public_key.clone(),
            };
            let pk = keys::parse_public(&pk_text)?;
            let f = std::fs::File::open(&evidence).map_err(|e| format!("{}: {e}", evidence.display()))?;
            m.verify_content(&key_id, &pk, f).map_err(|e| e.to_string())?;
            Ok(format!("OK: {} verified ({} bytes, sha256 {})", evidence.display(), m.manifest.size, m.manifest.digest))
        }
    }
}

fn main() -> ExitCode {
    match run(Cli::parse()) {
        Ok(msg) => {
            println!("{msg}");
            ExitCode::SUCCESS
        }
        Err(e) => {
            eprintln!("error: {e}");
            ExitCode::FAILURE
        }
    }
}
