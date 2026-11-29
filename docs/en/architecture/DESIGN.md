# PELORUS — Master Design Document

> **Status:** Baseline v1.0 · **Release target:** v0.1 "Foundation" · **Owner:** Architecture
> 🇹🇷 Türkçe: [../../tr/architecture/DESIGN.md](../../tr/architecture/DESIGN.md)

PELORUS is an enterprise **Digital Forensics & Incident Response (DFIR)** web platform. It collects,
preserves, analyses, correlates and investigates digital evidence across Windows, Linux and macOS
fleets — one product, sold as independently licensable modules.

*Pelorus*: the navigation instrument used to take bearings. The platform gives incident responders
their bearing in an incident.

---

## 1. Fixed decisions

| Topic | Decision | Record |
|---|---|---|
| Product shape | One platform, independently licensable modules | §3, ADR-001 |
| Architecture | Modular monolith + plugin/adapters + independently deployable workers | ADR-001 |
| Client | **Web application** (React + TypeScript), same origin as the API | ADR-006 |
| Backend | Rust (Axum, Tokio, SQLx) | TECH-STACK |
| Endpoint collection | Native Rust agent **and** Velociraptor backend (unmodified, out-of-process) | ADR-002, ADR-004 |
| Evidence integrity | SHA-256 content hash + Ed25519-signed manifest, immutable originals | ADR-003 |
| Open source | Reuse permissive code as libraries; copyleft only across a process boundary | ADR-005, OSS-EVALUATION |
| Deployment | Hybrid / on-premises / private cloud; Docker Compose → Kubernetes | §12 |
| AI | Local / private inference, supervised (human approval) | §9 |
| Target market | SMB → mid-market → enterprise | §3 |

## 2. Architecture principles

1. **Evidence first.** Originals are never modified; every derived record links back to an Evidence ID.
2. **Zero-trust endpoints.** Outbound-only mTLS; agents accept only signed, policy-permitted tasks. No remote shell.
3. **Modular by contract.** Modules talk through public commands, queries and versioned events — never through each other's tables.
4. **Replaceable engines.** Every analysis tool sits behind an adapter; swapping Hayabusa for Chainsaw must not touch the domain.
5. **Supervised automation.** AI and automation recommend; humans approve anything that changes an endpoint.
6. **Tenant isolation by default.** Application filters **and** PostgreSQL Row-Level Security.
7. **Licence-clean reuse.** Save effort with open source, without letting copyleft terms reach the proprietary core.
8. **Reproducible analysis.** Tool name, version, parameters and raw output are stored with every result.

## 3. Product: one platform, sellable modules

The platform is always the same binary set. What differs per customer is the **signed license**
(entitlements + limits), the **deployment topology** and the **enabled integrations**.

| Edition | Modules (summary) |
|---|---|
| **CORE** | Identity, Tenant, Licensing, Audit, Case, Endpoint, Policy, Notifications, Basic Collection, Basic Evidence, Basic Reporting |
| **PROFESSIONAL** | CORE + Analysis, Windows/Linux Forensics, Detection, Timeline, Threat Hunting, MITRE ATT&CK |
| **ENTERPRISE** | PROFESSIONAL + Memory, Disk, Malware, Network Forensics, Threat Intel, Correlation, AI Investigation, Response & Approval, Compliance, Distributed Workers |
| **CUSTOM** | Any entitled subset, offline/air-gapped deployment, custom integrations |

The catalogue is code: every module ships a manifest in [`modules/<id>/module.yaml`](../../../modules)
declaring group, dependencies, entitlement, editions, resources, capabilities and integrations.
`pelorus-module-runtime` validates the catalogue at start-up:

* unknown dependency → refuse to start;
* dependency cycle → refuse to start;
* **layering rule**: a module may depend only on the same or a lower group (`core < dfir < intelligence < enterprise`);
* activation per license, in topological order: a module whose dependency is not entitled is skipped — the platform still boots.

Licensing rules (implemented in `pelorus-licensing`):

* Offline licenses are **Ed25519-signed by the vendor**; deployments hold only public keys (key rotation by `key_id`).
* Licenses are bound to the **installation** (`PELORUS_INSTALLATION_ID`, configured per deployment — never taken from the license), have a validity window and a grace period.
* The license is re-evaluated hourly; any problem (forged, foreign installation, expired) degrades to the CORE edition instead of stopping the platform.
* Entitlements are enforced **server-side on every protected route** (`AppState::require_module`) — a hidden button is not authorisation.
* Expiry never deletes data. Evidence, cases, audit and reports stay readable.

## 4. Logical architecture

```
            Web application (React/TS)   ·   API clients / SOAR
                              │  HTTPS (same origin, OIDC)
┌─────────────────────────────▼──────────────────────────────────────┐
│ CONTROL PLANE — pelorus-api (modular monolith, Rust/Axum)          │
│  identity · tenant · licensing · audit · case · endpoint · policy  │
│  collection · evidence · detection · timeline · response · …       │
│  Module registry ─ entitlement gate ─ RBAC ─ tenant context        │
└──────┬──────────────────────┬───────────────────────┬──────────────┘
       │ SQL (RLS)            │ outbox → NATS JetStream│ S3 API
  PostgreSQL            ┌─────▼───────────────────────┐ Object storage
  (metadata, audit)     │ DATA PLANE — stateless workers│ (evidence bytes)
  OpenSearch (events)   │ parser · detection · timeline │
                        │ memory · disk · network · AI  │
                        │ reporting · enrichment        │
                        └─────┬───────────────────────┘
                              │ adapters (process / container boundary)
          Velociraptor · Hayabusa · Chainsaw · Volatility 3 · Plaso · Zeek · Suricata · MISP · OpenCTI
                              ▲
     ┌────────────────────────┴───────────────────────┐
     │ ENDPOINTS: pelorus-agent (Rust)  │  Velociraptor client │
     │ Windows · Linux · macOS — outbound mTLS only           │
     └─────────────────────────────────────────────────────────┘
```

**Control plane** keeps working when workers are down: cases, evidence metadata and audit stay available.
**Data plane** workers are stateless; all durable state lives in PostgreSQL / object storage / OpenSearch.

### 4.1 Module internals

Every module follows the same layout (enforced by review, later by `cargo xtask check-modules`):

```
modules/<id>/
  module.yaml        manifest (catalogue + licensing)
  domain/            entities, value objects, invariants (no I/O)
  application/       commands, queries, use cases, authorisation
  infrastructure/    repositories, message bus, adapters
  api/               HTTP routes / public Rust interface
  tests/
```

In v0.1 the case and audit modules live inside `apps/api-server` and `crates/domain`; they are split into
`modules/case-management` and `modules/audit` crates in Sprint 2, once a second consumer exists.

### 4.2 Communication

| Path | Protocol |
|---|---|
| Browser ↔ API | HTTPS, REST + JSON, OpenAPI 3.1 (`schemas/openapi`) · SSE for live status |
| Agent enrollment | HTTPS, one-time token + CSR |
| Agent control | gRPC bidi stream over HTTP/2 + mTLS (`schemas/protobuf/agent/v1`) |
| Task delivery | Protobuf envelope, Ed25519 signature over canonical bytes |
| Evidence upload | Resumable HTTPS (tus-compatible), then hash verification |
| Module ↔ module | In-process interfaces; versioned events on NATS JetStream via **transactional outbox** |
| Control plane ↔ Velociraptor | Velociraptor API client (mTLS) across a process boundary |

Events use the envelope in `schemas/events/envelope.v1.schema.json`; consumers are idempotent on `event_id`.

## 5. Module catalogue

| Group | Module | Responsibility (summary) | Reused open source |
|---|---|---|---|
| core | identity_access | OIDC/OAuth2 login, MFA via IdP, roles, API credentials | Keycloak (Apache-2.0) |
| core | tenant_management | Tenants, quotas, tenant policies | — |
| core | licensing | Signed licenses, entitlements, limits | — |
| core | audit | Append-only audit, verifiable export | — |
| core | case_management | Incident lifecycle, assignment, notes | (TheHive via API, optional) |
| core | endpoint_management | Enrollment, inventory, health, certificates, groups | osquery (Apache-2.0) |
| core | policy_management | Versioned collection / approval / retention policies | — |
| core | notifications | Email, in-app, webhook | — |
| dfir | collection | Profiles (basic/extended/deep/custom), scheduling, signed tasks | **Velociraptor** (backend), osquery |
| dfir | evidence_management | Registration, hashing, signed manifests, custody, retention | — |
| dfir | analysis | Format identification, parsing, normalisation | `evtx`, `notatin`, `mft` crates |
| dfir | windows / linux / macos_forensics | OS artifact parsers | `evtx`, `notatin`, `mft`, Hayabusa*, Chainsaw* |
| dfir | memory_forensics | Image validation, process/module/injection analysis | Volatility 3*, MemProcFS* |
| dfir | disk_forensics | Image ingestion, filesystem timeline, carving | The Sleuth Kit* |
| dfir | malware_analysis | Static analysis, YARA, capabilities | **YARA-X** (BSD-3), capa (Apache-2.0) |
| dfir | network_forensics | PCAP, flows, DNS/HTTP/TLS metadata, IDS | Zeek (BSD-3), Suricata* |
| dfir | reporting | Executive / technical / forensic / custody reports | — |
| intelligence | detection | Sigma, YARA, IOC, behavioural rules; severity ≠ confidence | Sigma rules (DRL-1.1), YARA-X |
| intelligence | timeline | Normalised UTC + original timestamps, super-timeline | Plaso (Apache-2.0), Timesketch (optional) |
| intelligence | correlation | Process trees, cross-endpoint chains, provenance | — |
| intelligence | threat_intelligence | IOC ingestion and enrichment (opt-in egress) | OpenCTI (API), MISP* (API) |
| intelligence | threat_hunting | Saved hunts, campaigns, fleet queries | Velociraptor VQL, osquery SQL |
| intelligence | mitre_attack | Technique mapping, coverage | ATT&CK data (ToU) |
| intelligence | ai_investigation | Evidence-grounded summaries and recommendations | vLLM (Apache-2.0), Ollama (MIT) |
| enterprise | response | Isolation/kill/quarantine **requests**, four-eyes approval | Velociraptor (execution, later) |
| enterprise | compliance | ISO 27001 / NIS2 / DORA / GDPR evidence packs | — |
| enterprise | distributed_workers | Worker pools, GPU routing, multi-site | NATS |

\* copyleft or custom licence → **external process/container only**, never linked or modified (ADR-005).

## 6. Endpoint collection

Two interchangeable backends implement the Collection Engine's `CollectionBackend` contract:

1. **Velociraptor backend (available first, ADR-004).** PELORUS drives an unmodified Velociraptor
   server through its API client: list clients, schedule artifact collections, poll flow state,
   fetch results. PELORUS maps its artifact vocabulary (`running_processes`, `network_connections`, …)
   to Velociraptor artifacts (`Windows.System.Pslist`, …) in `integrations/velociraptor`. VQL text is
   static; values are validated and passed as query environment variables (no injection).
2. **Native `pelorus-agent` (Rust).** Shared core, OS adapters, signed tasks, local spool, signed
   updates. v0.1 ships collectors + evidence packaging + task verification; enrollment/mTLS/spool in Sprint 2.

Collection levels: **basic** (processes, users, network) → **extended** (services, tasks, autoruns,
event logs, registry) → **deep** (memory, disk, full filesystem; requires a separate approval) → **custom**.
Every profile is versioned and carries resource limits (time, bytes, parallelism).

### 6.1 Signed tasks (ADR-002)

The agent verifies, in order: trusted key → payload hash → signature over canonical bytes → endpoint
and tenant binding → time window and maximum lifetime → local capability allow-list → approval id
for deep/response tasks → replay (task id + nonce). Implemented and tested in `crates/task-protocol`.

## 7. Evidence management (ADR-003)

* Evidence bytes → S3-compatible object storage (write-once bucket policy / object lock in production).
* Metadata → PostgreSQL `evidence` table; **delete is blocked by a trigger**; custody log is append-only.
* Each item has a **signed manifest**: evidence/tenant/case/endpoint ids, artifact, original name,
  SHA-256, size, collection time, acquisition method, collector + version.
* Two separate checks: the **signature** proves who produced the manifest; the **hash** proves the bytes.
* Derived/normalised data is stored separately and always references the original Evidence ID.

## 8. Analysis, detection, timeline, correlation

* **Adapter contract** (`AnalysisPlugin`): `validate(input)` → `execute(input, ctx)` → output with status,
  tool + parser versions, raw output location, normalised records, detections, warnings, duration.
* Raw tool output is preserved as derived evidence; tool failure never invalidates the original.
* **Detection model:** `rule_id`, provenance (provider + rule version), `severity` **and** `confidence`
  (0–1) as separate fields, entity ids, evidence ids, ATT&CK techniques, status.
* **Timeline:** original timestamp + source timezone preserved next to normalised UTC.
* **Correlation:** process→parent, process→file, process→network, user→logon, host→remote, file→hash→IOC;
  every edge keeps references to its source records. PostgreSQL + OpenSearch in v0.x; graph store only if measured need.

## 9. AI investigation (supervised)

* Single orchestrator with specialised workflows; models served locally (vLLM / Ollama) and routed by task.
* The model calls **backend tools only**: `get_case_context`, `search_events`, `get_process_tree`,
  `get_detection_details`, `get_evidence_metadata`, `query_timeline`, `lookup_ioc`,
  `request_additional_collection` (creates an approval request only), `create_investigation_note`, `generate_report`.
* No SQL, shell, endpoint command, evidence deletion or unrestricted network access.
* Autonomy levels: L0 read-only analysis · L1 suggestions + collection requests needing approval ·
  L2 response recommendations needing separate authorisation · L3 automated response — out of scope.
* Every answer cites evidence ids; prompts are versioned; AI interactions are audited; evaluation sets
  measure false positives and unsupported claims.

## 10. Security architecture (summary — see THREAT-MODEL)

| Area | Control |
|---|---|
| Agent identity | Per-endpoint certificate, mTLS, revocation |
| Task integrity | Ed25519 signatures, replay protection, capability allow-list |
| Evidence integrity | SHA-256 + signed manifest, immutable originals, custody log |
| Authentication | OIDC (Authorization Code + PKCE in the browser), MFA at the IdP |
| Authorisation | RBAC (9 roles) + module entitlements + policy, deny by default |
| Tenant isolation | Tenant-scoped queries + PostgreSQL RLS (`FORCE`); API runs as restricted `pelorus_app` role (no superuser, `NOBYPASSRLS`, no DDL) — tested |
| Audit | Append-only (trigger-enforced), exportable with signatures |
| Web | Same-origin, strict CSP, no tokens in URLs, no third-party scripts |
| Supply chain | Locked dependencies, `cargo deny`, `npm audit`, SBOM + signed images (CT-009) |
| Response | Four-eyes approval (DB `CHECK`), no unapproved endpoint changes |

## 11. Data architecture

PostgreSQL holds metadata and is the system of record; tables are owned by modules
(see `migrations/` and DATABASE notes in the ADRs). OpenSearch holds high-volume events and
detections, partitioned by tenant and time. Object storage holds evidence bytes and reports.
Timeline/event tables use time partitioning once volumes require it.

## 12. Deployment

| Stage | Topology |
|---|---|
| 1. Dev / pilot | Docker Compose on one host (`infrastructure/docker/compose.yaml`) |
| 2. Growth | Control plane + separate worker hosts (CPU / memory / GPU) |
| 3. Enterprise | Kubernetes (Helm), HA control plane, worker node pools, GPU pool |
| 4. Multi-site | Central management, regional evidence stores and workers |

Production hardening (not in the dev compose): pinned image digests, TLS everywhere, NATS auth,
OpenSearch security plugin, secrets from Vault/KMS, read-only non-root containers (already applied
to `api` and `web`), backups with restore tests.

## 13. Architecture rules (non-negotiable)

1. All agents share one Rust core; OS specifics live in adapters.
2. Agent ↔ server uses mTLS; every remote task is signed.
3. Evidence originals are never modified; every artifact carries an Evidence ID; every detection links to evidence.
4. Every analysis tool integrates through the adapter interface; copyleft tools only out of process.
5. AI uses only permitted tools; response actions require human approval.
6. Workers are stateless; tenants are isolated everywhere; raw and normalised data are stored separately.
7. Every release is reproducible, with SBOM and signatures.

## 14. Quality targets (v0.1 acceptance — measured, not assumed)

| Test | Target |
|---|---|
| Parse 1 M normalised events | < 10 min |
| 100 k detections stored | < 5 min |
| 10 GB evidence upload | resumes after interruption |
| Agent reconnect | < 60 s |
| Worker failure | controlled retry, no evidence loss |
