# Technology Stack

> 🇹🇷 Türkçe: [../../tr/architecture/TECH-STACK.md](../../tr/architecture/TECH-STACK.md)

Versions are pinned in `Cargo.lock` and `apps/web/package-lock.json`; image tags are pinned in
`infrastructure/docker/compose.yaml` and move to digests for releases.

| Layer | Technology | Why |
|---|---|---|
| Language (backend, agent, workers) | **Rust 2024 edition** (stable) | Memory safety for hostile inputs (evidence), one language for agent + server, small static binaries |
| HTTP API | Axum 0.8, Tokio, tower-http | Mature async stack; middleware for request id, timeouts, body limits |
| Database access | SQLx 0.8 (runtime-checked queries), migrations in `migrations/` | No ORM magic; SQL reviewed like code |
| Agent RPC | Tonic (gRPC) + Protobuf, rustls (mTLS) | Bidirectional streaming, outbound-only connections |
| Crypto | ed25519-dalek, sha2, rustls | Audited pure-Rust implementations |
| Agent system data | sysinfo, OS adapters (ETW/EVTX/Registry, procfs/journald, Unified Log) | Cross-platform core, native depth per OS |
| Parsing | `evtx`, `notatin`, `mft`, YARA-X | Permissive, native Rust forensic parsers |
| Web application | **React 19 + TypeScript + Vite**, TanStack Query | Browser-based analyst workstation (ADR-006) |
| Web styling | Plain CSS design tokens (light/dark); component library decided in CT-049 | Zero runtime CSS dependencies in v0.1 |
| Web tests | Vitest + Testing Library, Playwright (E2E, CT-057+) | Fast unit tests, real-browser flows |
| Identity | OIDC / OAuth 2.0 (Keycloak default), Authorization Code + PKCE | Works with customer IdPs (Entra ID, Okta, …) |
| Metadata store | PostgreSQL 17 with RLS | System of record, tenant isolation in depth |
| Event search | OpenSearch 2.x | Large-volume event/detection search |
| Evidence store | Any S3 API (SeaweedFS bundled; Ceph RGW, AWS S3, …) | Object lock / WORM support |
| Messaging | NATS JetStream | Lightweight, persistent queues and event bus |
| AI inference | vLLM / Ollama behind an internal model router | Local, private, GPU-pooled |
| Observability | OpenTelemetry, tracing, Prometheus (+ Grafana/Loki operator side) | One correlation id from endpoint to report |
| Packaging | Docker (multi-stage, non-root, read-only), Compose → Helm/Kubernetes | Same images from pilot to enterprise |
| CI/CD | GitHub Actions: fmt, clippy `-D warnings`, tests incl. PostgreSQL, 3-OS agent matrix, cargo-deny, npm audit | Quality + licence gates on every PR |

## Toolchain prerequisites (developers)

* Rust stable ≥ 1.88 (`rustup`), `cargo fmt`, `cargo clippy`
* Node.js 24 LTS + npm
* Docker Desktop / Engine 24+
* Optional: `protoc` (Sprint 2), Velociraptor binary for the collection backend
