# PELORUS

**Enterprise Digital Forensics & Incident Response platform** — collect, preserve, analyse and
investigate evidence across Windows, Linux and macOS. One web platform, independently licensable modules.

> 🇹🇷 [Türkçe README](README.tr.md)

| | |
|---|---|
| Status | v0.1 "Foundation" in development — Sprint 1 complete |
| Backend / agent | Rust 2024 (Axum, Tokio, SQLx) |
| Client | Web application (React + TypeScript + Vite), EN/TR |
| Collection | Native Rust agent + Velociraptor backend (out of process) |
| Data | PostgreSQL (RLS) · OpenSearch · S3-compatible storage · NATS JetStream |

## What works today

* **Case management** API + web UI: create, list, update, lifecycle transitions
  (`new → open → investigating → containment → eradication → recovery → closed`), close.
* **Security core:** RBAC (9 roles), tenant isolation (app filters + PostgreSQL RLS, tested),
  append-only audit (DB-enforced), standard error envelope, request ids.
* **Modular licensing:** 29-module catalogue (`modules/*/module.yaml`) validated at start-up;
  Ed25519-signed offline licenses decide which modules activate.
* **Evidence integrity:** streaming SHA-256 + signed manifests; tamper detection.
* **Signed task protocol:** canonical-bytes Ed25519 envelopes with replay, expiry, binding and capability checks.
* **Native agent:** `pelorus-agent collect --artifact running_processes …` → JSONL evidence + signed manifest; `verify`.
* **Velociraptor backend:** injection-safe adapter (list clients, start collections, flow state, results).

## Quick start

```bash
# Rust tests (add PELORUS_TEST_DATABASE_URL=postgres://… to include the PostgreSQL/RLS suite)
cargo test --workspace

# API (in-memory store, dev tokens) + web app
PELORUS_ENV=development PELORUS_DEV_TOKENS_FILE=infrastructure/dev/dev-tokens.json cargo run -p pelorus-api
cd apps/web && npm install && npm run dev          # http://localhost:5173 — token: dev-analyst

# Full stack in containers
cp infrastructure/docker/.env.example infrastructure/docker/.env   # then edit the values
docker compose -f infrastructure/docker/compose.yaml -f infrastructure/docker/compose.dev.yaml up -d --build  # http://localhost:8081

# Agent
cargo run -p pelorus-agent -- keygen --key agent.key
cargo run -p pelorus-agent -- collect --artifact running_processes --tenant <uuid> --case <uuid> --endpoint <uuid> --key agent.key --out .
cargo run -p pelorus-agent -- verify --manifest <file>.manifest.json --evidence <file>.jsonl --public-key agent.key.pub --key-id agent-local
```

## Repository layout

```
apps/api-server        control-plane API (modular monolith host)
apps/web               analyst web application
agents/pelorus-agent   native endpoint agent
crates/                domain · module-runtime · licensing · evidence-core · task-protocol
integrations/          adapters to external engines (velociraptor, …)
modules/               module catalogue manifests (licensing unit)
migrations/            PostgreSQL schema (RLS, append-only audit, evidence)
schemas/               OpenAPI · Protobuf (agent) · event envelope
infrastructure/        Docker, nginx, dev fixtures
docs/en · docs/tr      architecture, ADRs, roadmap, process (bilingual)
```

## Documentation

| | English | Türkçe |
|---|---|---|
| Master design | [DESIGN](docs/en/architecture/DESIGN.md) | [DESIGN](docs/tr/architecture/DESIGN.md) |
| Open-source evaluation | [OSS-EVALUATION](docs/en/architecture/OSS-EVALUATION.md) | [OSS-EVALUATION](docs/tr/architecture/OSS-EVALUATION.md) |
| Technology stack | [TECH-STACK](docs/en/architecture/TECH-STACK.md) | [TECH-STACK](docs/tr/architecture/TECH-STACK.md) |
| Threat model | [THREAT-MODEL](docs/en/architecture/THREAT-MODEL.md) | [THREAT-MODEL](docs/tr/architecture/THREAT-MODEL.md) |
| Roadmap & backlog | [ROADMAP](docs/en/process/ROADMAP.md) | [ROADMAP](docs/tr/process/ROADMAP.md) |
| Development process | [SDLC](docs/en/process/SDLC.md) | [SDLC](docs/tr/process/SDLC.md) |
| Decisions | [ADRs](docs/en/adr) | [ADR'ler](docs/tr/adr) |

## Licence

Proprietary — see [LICENSE](LICENSE). Third-party components: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
Copyleft tools (e.g. Velociraptor, AGPL-3.0) are used only as separate, unmodified programs ([ADR-005](docs/en/adr/ADR-005-open-source-licensing.md)).
The product name is a working title pending trademark clearance.
