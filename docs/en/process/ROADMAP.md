# Roadmap & Release Plan

> 🇹🇷 Türkçe: [../../tr/process/ROADMAP.md](../../tr/process/ROADMAP.md) · Process: [SDLC.md](SDLC.md)

Two-week sprints. Each release is a GitHub **milestone**; each CT item is a GitHub **issue**
(labels `epic:*`, `module:*`, `priority:P0..P2`). Status below reflects the repository state.

Legend: ✅ done · 🟡 in progress / partial · ⬜ planned

## 1. Release train

| Release | Theme | Key content | Target |
|---|---|---|---|
| **v0.1 Foundation** | Core platform + collection MVP | Case/endpoint/evidence core, Velociraptor backend, native agent basics, Sigma/YARA, EVTX, process tree, basic timeline, web app | Sprint 1–6 (≈ 12 weeks) |
| v0.2 Memory & AI | Investigate deeper | Memory forensics (Volatility 3 worker), AI investigation L0/L1, OIDC hardening | +8 weeks |
| v0.3 Network & Timeline | See the wire | Zeek/Suricata workers, PCAP, advanced timeline (Plaso) | +8 weeks |
| v0.4 Correlation & Intel | Connect the dots | Correlation engine, MITRE ATT&CK mapping, OpenCTI/MISP | +8 weeks |
| v0.5 Scale | Grow | Distributed workers, Kubernetes/Helm, GPU inference pool | +8 weeks |
| v0.6 Response | Act safely | Response & approval workflows, four-eyes, Velociraptor-executed actions | +8 weeks |
| v0.7 Enterprise | Operate at scale | Multi-tenant admin, HA, advanced audit, compliance packs | +8 weeks |
| **v1.0 GA** | Production-ready full DFIR | Hardening, pen-test, legal/licence review, signed releases | after v0.7 |

## 2. v0.1 sprint plan

| Sprint | Goal | Exit criteria |
|---|---|---|
| **S1 Foundation** | Repo, workspace, core crates, API + DB, web app, CI | ✅ case CRUD end-to-end in browser; CI green |
| S2 Endpoint foundation | Agent enrollment, mTLS transport, heartbeat, spool; endpoint inventory API; Velociraptor client sync | Agents on 3 OS enroll and heartbeat; Velociraptor clients listed |
| S3 Collection | Collection profiles, signed task creation + approval, Velociraptor flows, native collectors | Basic triage collected from 3 OS via both backends |
| S4 Evidence & analysis | Resumable upload, S3 adapter, verification, custody; normalised schema; EVTX parser | Evidence verified end-to-end; EVTX normalised |
| S5 Detection & timeline | Sigma + YARA-X engines, Hayabusa adapter, detection store, process tree, basic timeline | Detections with provenance; process tree in UI |
| S6 Hardening & release | Integration tests on 3 OS, tamper/isolation/offline tests, packaging, SBOM, legal review | All v0.1 acceptance criteria met |

## 3. v0.1 backlog (epics → CT items)

### EPIC-01 Repository & infrastructure
| ID | Item | Prio | Status |
|---|---|---|---|
| CT-001 | Rust workspace (edition 2024, lints, fmt/clippy config) | P0 | ✅ |
| CT-002 | **Web application** scaffold (React + TS + Vite, EN/TR) — *replaces Tauri* | P0 | ✅ |
| CT-003 | Docker Compose dev/pilot stack | P0 | ✅ |
| CT-004 | PostgreSQL migrations (core + DFIR foundation, RLS, append-only) | P0 | ✅ |
| CT-005 | NATS JetStream integration + transactional outbox | P0 | ⬜ |
| CT-006 | CI pipeline: fmt, clippy, tests (+PostgreSQL), 3-OS agent matrix, cargo-deny, npm audit | P0 | ✅ |
| CT-007 | OpenTelemetry tracing + metrics, correlation id propagation | P1 | 🟡 request id done |
| CT-008 | Dev/prod configuration split (env-only, prod guards) | P0 | ✅ |
| CT-009 | Container image signing + SBOM (cosign, syft) | P1 | ⬜ |
| CT-071 | Replace `chrono` (unmaintained, RUSTSEC-2026-0543) with `jiff` or `time` | P1 | ⬜ |

### EPIC-02 Core backend
| ID | Item | Prio | Status |
|---|---|---|---|
| CT-010 | Axum API host, standard error envelope, request id, limits, timeouts | P0 | ✅ |
| CT-011 | OIDC authentication (Keycloak default, PKCE in browser) | P0 | ⬜ (dev tokens in place) |
| CT-012 | RBAC (9 roles, deny-by-default) | P0 | ✅ |
| CT-013 | Tenant management API | P0 | 🟡 tenant context + RLS done |
| CT-014 | Case CRUD + lifecycle | P0 | ✅ |
| CT-015 | Endpoint registration API | P0 | ⬜ |
| CT-016 | Audit logging (append-only, same transaction) | P0 | ✅ |
| CT-017 | OpenAPI 3.1 contract + generated TS client | P1 | 🟡 contract written |
| CT-065 | Module runtime + catalogue + license-driven activation | P0 | ✅ |
| CT-066 | Signed offline licenses + entitlement gate | P0 | ✅ |

### EPIC-03 Rust agent
| ID | Item | Prio | Status |
|---|---|---|---|
| CT-018 | Shared agent core + OS adapter layout | P0 | 🟡 |
| CT-019 | mTLS transport (tonic + rustls) | P0 | ⬜ |
| CT-020 | Enrollment workflow (token + CSR) | P0 | ⬜ |
| CT-021 | Signed task validation | P0 | ✅ (`task-protocol`) |
| CT-022 | Heartbeat | P0 | ⬜ |
| CT-023 | Local task spool + persisted replay guard | P0 | ⬜ |
| CT-024 | Signed update verification + rollback | P1 | ⬜ |

### EPIC-04 Artifact collection
| ID | Item | Prio | Status |
|---|---|---|---|
| CT-025/26/27 | Process collector Windows / Linux / macOS | P0 | 🟡 cross-platform collector done; OS-native depth pending |
| CT-028 | Network connection collector | P0 | ⬜ |
| CT-029 | Logged-in users collector | P0 | ⬜ |
| CT-030 | Service inventory | P1 | ⬜ |
| CT-031 | Startup / persistence inventory | P1 | ⬜ |
| CT-032 | Collection profiles (versioned, limits) | P0 | ⬜ |
| CT-033 | Collection resource limits | P0 | ⬜ |
| CT-067 | **Velociraptor backend adapter** (clients, flows, results; injection-safe) | P0 | ✅ |
| CT-068 | Velociraptor client ↔ endpoint inventory sync | P0 | ⬜ |
| CT-069 | Velociraptor artifact mapping verification per server | P1 | ⬜ |

### EPIC-05 Evidence management
| ID | Item | Prio | Status |
|---|---|---|---|
| CT-034 | Evidence manifest | P0 | ✅ |
| CT-035 | SHA-256 streaming | P0 | ✅ |
| CT-036 | Resumable evidence upload (tus) | P0 | ⬜ |
| CT-037 | S3 storage adapter (object lock) | P0 | ⬜ |
| CT-038 | Evidence verification API | P0 | 🟡 library done |
| CT-039 | Chain of custody | P0 | 🟡 schema done |
| CT-040 | Evidence access audit | P0 | ⬜ |

### EPIC-06 Analysis engine
| ID | Item | Prio | Status |
|---|---|---|---|
| CT-041 | Normalised evidence/event schema | P0 | ⬜ |
| CT-042 | JSONL parser (Velociraptor + agent output) | P0 | ⬜ |
| CT-043 | Sigma integration (native evaluator) | P0 | ⬜ |
| CT-044 | YARA-X integration | P0 | ⬜ |
| CT-045 | Hayabusa adapter (external) | P1 | ⬜ |
| CT-046 | Detection result storage (OpenSearch) | P0 | ⬜ |
| CT-047 | Process tree | P0 | ⬜ |
| CT-048 | Basic timeline | P0 | ⬜ |

### EPIC-07 Web application
| ID | Item | Prio | Status |
|---|---|---|---|
| CT-049 | Dashboard + design system decision | P1 | ⬜ |
| CT-050 | Case management UI | P0 | 🟡 register, SLA, lifecycle, close/re-open done |
| CT-051 | Endpoint inventory UI | P0 | ⬜ |
| CT-052 | Live collection status (SSE) | P1 | ⬜ |
| CT-053 | Evidence explorer | P0 | ⬜ |
| CT-054 | Detection explorer | P0 | ⬜ |
| CT-055 | Timeline view | P0 | ⬜ |
| CT-056 | Audit UI | P1 | ⬜ |
| CT-070 | Module / license view | P1 | ✅ |
| CT-072 | Eight interface modes, brand emblem & icon set, EN/TR | P1 | ✅ |
| CT-073 | Settings menu (style, density, language, account, about) | P1 | ✅ |
| CT-074 | Public in-browser demo on GitHub Pages ("Try it online") | P1 | ✅ |

### EPIC-08 Testing & release
| ID | Item | Prio | Status |
|---|---|---|---|
| CT-057/58/59 | Integration tests Windows / Linux / macOS | P0 | 🟡 CI matrix in place |
| CT-060 | Evidence tampering tests | P0 | ✅ |
| CT-061 | Task signature tests | P0 | ✅ |
| CT-062 | Tenant isolation tests (app + RLS) | P0 | ✅ |
| CT-063 | Offline agent tests | P0 | ⬜ |
| CT-064 | v0.1 release packaging + licence/legal review | P0 | ⬜ |

## 4. v0.1 acceptance criteria

1. Agent enrollment works on Windows, Linux, macOS (native agent) and Velociraptor clients are listed.
2. Process, user and network collection on all three OS, via both backends.
3. Task and upload state survive agent disconnects.
4. Every task passes signature and policy validation.
5. Evidence verified with SHA-256 + signed manifest.
6. One case can hold multiple endpoints.
7. Sigma and YARA analyses run.
8. Hayabusa adapter produces results on EVTX.
9. Analyst sees process tree and a basic timeline in the web app.
10. Audit records contain user, action, time.
11. Tenants cannot access each other's data.
12. No response action without approval.
