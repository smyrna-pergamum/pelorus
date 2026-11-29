# Threat Model (STRIDE, v0.1 baseline)

> 🇹🇷 Türkçe: [../../tr/architecture/THREAT-MODEL.md](../../tr/architecture/THREAT-MODEL.md)

A DFIR platform is a high-value target: it holds evidence, has reach into every endpoint, and its
findings may be used in court. Assume a capable attacker who may already control some endpoints.

## Assets

Evidence bytes and manifests · chain of custody · task-signing keys · license-signing key (vendor only)
· agent certificates · case data · audit trail · tenant boundaries · AI prompts and outputs.

## Trust boundaries

1. Browser ↔ API (internet / corporate network)
2. Endpoint agent ↔ control plane (possibly compromised endpoint)
3. Control plane ↔ workers ↔ external tools (hostile evidence content)
4. Tenant ↔ tenant (shared infrastructure)
5. PELORUS ↔ Velociraptor server (separate program, API credentials)

## Threats and mitigations

| # | STRIDE | Threat | Mitigation | Status |
|---|---|---|---|---|
| T1 | Spoofing | Rogue server pushes tasks to agents | Ed25519-signed tasks; trusted keys from enrollment; mTLS | ✅ verified in `task-protocol` tests |
| T2 | Tampering | Replay / modification of a captured task | Canonical-bytes signature, payload hash, expiry, max lifetime, nonce + task-id replay guard | ✅ tested |
| T3 | Elevation | Task used as a remote shell | No exec task type exists; capability allow-list; deep/response tasks need approval id | ✅ tested |
| T4 | Tampering | Evidence modified after collection | SHA-256 + signed manifest, constant-time compare, size check, delete-blocking trigger, append-only custody | ✅ tested (agent + DB) |
| T5 | Info disclosure | Tenant A reads tenant B data | Tenant-scoped queries + RLS `FORCE` enforced for the non-owner `pelorus_app` role; 404 for foreign ids | ✅ tested against PostgreSQL |
| T6 | Repudiation | Analyst denies an action | Append-only audit (trigger blocks UPDATE/DELETE/TRUNCATE), written in the same transaction as the change | ✅ tested |
| T7 | Elevation | User calls an unlicensed / unauthorised API | Server-side RBAC + module entitlement gate on every route | ✅ tested |
| T8 | Tampering | Customer forges or re-uses a license | Vendor-only Ed25519 key, binding to the configured installation id, validity window, hourly re-check | ✅ tested |
| T9 | Injection | VQL injection via client/flow ids | Strict id validation, static VQL, values passed as `--env`, no shell | ✅ tested |
| T10 | DoS / RCE | Malicious evidence exploits a parser | Rust parsers; copyleft/native tools in isolated, resource-limited containers; no network for workers | 🟡 Sprint 4 |
| T11 | Info disclosure | Private evidence sent to external TI / AI | Enrichment opt-in per tenant; local inference by default | 🟡 v0.2 |
| T12 | Elevation | AI agent performs actions | Tool allow-list; collection requests become approval requests; no response tools | 🟡 v0.2 |
| T13 | Spoofing | Stolen browser token | OIDC + PKCE, short-lived tokens, same-origin, strict CSP, no tokens in URLs | 🟡 CT-011 |
| T14 | Tampering | Supply-chain compromise | Locked deps, cargo-deny, npm audit, Dependabot, SBOM + signed images | 🟡 CT-009 |
| T15 | Elevation | Self-approval of response actions | DB `CHECK (decided_by <> requested_by)` + application rule | 🟡 schema ready, API v0.6 |
| T16 | Info disclosure | Velociraptor API credential leak | API config stored as a secret file, least-privilege API role, rotation | 🟡 Sprint 3 |

## Residual risks

* Compromised endpoints can lie about their own state — collected data is evidence *from* the host, not proof *about* it.
* The vendor license-signing key is a crown jewel: HSM storage and an offline signing ceremony are required before GA.
