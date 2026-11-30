<p align="center">
  <img src="docs/assets/pelorus-logo.svg" alt="PELORUS — Digital Forensics · Incident Response" width="420">
</p>

<p align="center">
  <b>Enterprise Digital Forensics &amp; Incident Response platform</b><br>
  Collect, preserve, analyse and investigate evidence across Windows, Linux and macOS —<br>
  one web platform, open core (AGPL-3.0) with optional enterprise add-ons.
</p>

<p align="center">
  <a href="https://smyrna-pergamum.github.io/pelorus/"><b>▶ Try it online</b></a> ·
  <a href="README.tr.md">🇹🇷 Türkçe</a> ·
  <a href="docs/en/architecture/DESIGN.md">Design</a> ·
  <a href="docs/en/process/ROADMAP.md">Roadmap</a>
</p>

<p align="center">
  <a href="https://github.com/smyrna-pergamum/pelorus/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/smyrna-pergamum/pelorus/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/smyrna-pergamum/pelorus/actions/workflows/pages.yml"><img alt="Demo" src="https://github.com/smyrna-pergamum/pelorus/actions/workflows/pages.yml/badge.svg"></a>
</p>

---

## ▶ Try it online

**<https://smyrna-pergamum.github.io/pelorus/>** — the full analyst web application running entirely in
your browser on a synthetic incident (case *PEL-2026-0142*: encoded PowerShell → LSASS access → C2 beacon).
No sign-up, no backend, nothing leaves your browser; data resets on reload.

Things to try: switch the **Style** selector in the top bar, drag nodes in the *Investigation Graph*,
type `level:critical lsass` in *Log Analysis*, press **Replay** in *Timeline*, ask the *AI Investigation*
assistant to "summarize the incident", create and advance a case, toggle **TR / EN**.

## Eight interface modes

Every workspace has its own visual style. Use them as designed (*Style: per workspace*) or pin any one
style for the whole application.

| | |
|---|---|
| **1 · SOC Command Center** — live event stream, critical alerts, fleet health, KPIs<br><img src="docs/assets/screens/soc.png" alt="SOC Command Center" width="420"> | **2 · Digital Forensics Workstation** — evidence explorer, hex / strings / parsed views, custody, timeline strip<br><img src="docs/assets/screens/forensics.png" alt="Forensics Workstation" width="420"> |
| **3 · Investigation Graph** — draggable process → file → network → user graph with IOC and ATT&CK<br><img src="docs/assets/screens/graph.png" alt="Investigation Graph" width="420"> | **4 · Enterprise Case Management** — case register, lifecycle stepper, SLA, linked evidence (live API)<br><img src="docs/assets/screens/cases.png" alt="Case Management" width="420"> |
| **5 · Technical Analyst / Terminal** — query language, monospace log grid, JSON / XML / CSV<br><img src="docs/assets/screens/terminal.png" alt="Terminal" width="420"> | **6 · Clean Enterprise Light** — management view, report library, ISO 27001 / NIS2 / DORA / KVKK posture<br><img src="docs/assets/screens/light.png" alt="Reports and Compliance" width="420"> |
| **7 · Timeline Investigation** — multi-lane reconstruction, zoom, replay, attack-chain correlation<br><img src="docs/assets/screens/timeline.png" alt="Timeline" width="420"> | **8 · AI Investigation Workspace** — evidence-cited answers, confidence, human approval steps<br><img src="docs/assets/screens/ai.png" alt="AI Investigation" width="420"> |

Design notes: [docs/en/design/UI-MODES.md](docs/en/design/UI-MODES.md)

## What works today

| Area | Status |
|---|---|
| **Case management** API + UI — create, list, lifecycle (`new → open → investigating → containment → eradication → recovery → closed`), close / re-open | ✅ live |
| **Security core** — RBAC (9 roles), tenant isolation (app filters + PostgreSQL RLS under a restricted `pelorus_app` role), append-only audit, immutable evidence rows | ✅ tested |
| **Modular licensing** — 29-module catalogue, Ed25519-signed licenses bound to the installation, hourly re-check, CORE fallback | ✅ tested |
| **Evidence integrity** — streaming SHA-256 + signed manifests, tamper detection | ✅ tested |
| **Signed task protocol** — canonical-bytes Ed25519 envelopes, replay / expiry / binding / capability checks | ✅ tested |
| **Native agent** — `collect` → JSONL evidence + signed manifest, `verify` with the public key | ✅ Windows / Linux / macOS CI |
| **Velociraptor backend** — out-of-process, injection-safe VQL, streaming output cap | ✅ tested |
| **Web application** — 8 interface modes, EN / TR, dark & light, responsive, in-browser demo | ✅ |
| Endpoint enrollment / mTLS, evidence upload, Sigma / YARA-X, OIDC | ⬜ [roadmap](docs/en/process/ROADMAP.md) |
| AI investigation agent — local open models (llama.cpp / Ollama), tool access via MCP, evidence-cited answers, human approval for every action | ⬜ [roadmap](docs/en/process/ROADMAP.md) |

Workspaces other than *Cases* and *Modules* show clearly marked **DEMO** data until their backend modules land.

## Integrated modules

PELORUS connects three existing free tools from the same author as modules. Each keeps running as its own program; PELORUS talks to it through a module adapter and stores every finding with hash and provenance in the case's chain of custody.

| Module | What it adds | Repository | Licence | Status |
|---|---|---|---|---|
| **LANORA** | network inventory: devices, open ports, risks explained in plain language | [smyrna-pergamum/Lanora](https://github.com/smyrna-pergamum/Lanora) | GPL | ⬜ adapter on roadmap |
| **OSINT-Book** | source-first public research on domains, IPs, organisations, packages and hashes, every finding with source link | [smyrna-pergamum/osint-book](https://github.com/smyrna-pergamum/osint-book) | GPL | ⬜ adapter on roadmap |
| **DarkWatch AI** | dark-web, breach and ransomware-leak monitoring with a local AI analyst and STIX/MISP export | [smyrna-pergamum/darkwatch-ai](https://github.com/smyrna-pergamum/darkwatch-ai) | MIT | ⬜ adapter on roadmap |

The AI investigation agent reaches case data and modules only through read-only MCP tools, cites the evidence for every statement and proposes actions that a human must approve.

## Quick start

```bash
# Rust tests (add PELORUS_TEST_DATABASE_URL=postgres://… to include the PostgreSQL / RLS suite)
cargo test --workspace

# API (in-memory store, dev tokens) + web app
PELORUS_ENV=development PELORUS_DEV_TOKENS_FILE=infrastructure/dev/dev-tokens.json cargo run -p pelorus-api
cd apps/web && npm install && npm run dev       # http://localhost:5173 — token: dev-analyst
npm run dev:demo                                # same UI, in-browser demo data, no API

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
apps/api-server        control-plane API (modular monolith host, Rust / Axum)
apps/web               analyst web application (React / TypeScript / Vite) — 8 interface modes
agents/pelorus-agent   native endpoint agent (Rust)
crates/                domain · module-runtime · licensing · evidence-core · task-protocol
integrations/          adapters to external engines (velociraptor, …)
modules/               module catalogue manifests (licensing unit)
migrations/            PostgreSQL schema (RLS, restricted runtime role, append-only audit, evidence)
schemas/               OpenAPI · Protobuf (agent) · event envelope
infrastructure/        Docker, nginx, dev fixtures
docs/en · docs/tr      architecture, ADRs, roadmap, process, design (bilingual)
```

## Documentation

| | English | Türkçe |
|---|---|---|
| Master design | [DESIGN](docs/en/architecture/DESIGN.md) | [DESIGN](docs/tr/architecture/DESIGN.md) |
| Interface modes & brand | [UI-MODES](docs/en/design/UI-MODES.md) | [UI-MODES](docs/tr/design/UI-MODES.md) |
| Open-source evaluation | [OSS-EVALUATION](docs/en/architecture/OSS-EVALUATION.md) | [OSS-EVALUATION](docs/tr/architecture/OSS-EVALUATION.md) |
| Technology stack | [TECH-STACK](docs/en/architecture/TECH-STACK.md) | [TECH-STACK](docs/tr/architecture/TECH-STACK.md) |
| Threat model | [THREAT-MODEL](docs/en/architecture/THREAT-MODEL.md) | [THREAT-MODEL](docs/tr/architecture/THREAT-MODEL.md) |
| Roadmap & backlog | [ROADMAP](docs/en/process/ROADMAP.md) | [ROADMAP](docs/tr/process/ROADMAP.md) |
| Development process | [SDLC](docs/en/process/SDLC.md) | [SDLC](docs/tr/process/SDLC.md) |
| Decisions | [ADRs](docs/en/adr) | [ADR'ler](docs/tr/adr) |

## Licence

PELORUS core is free software under the **GNU Affero General Public License v3.0** — see [LICENSE](LICENSE).
You may use, study, modify and share it; if you run a modified version as a network service, you must offer its source to its users.

**Open core:** the platform core (agent, evidence integrity, signed task protocol, case management, AI investigation agent) stays AGPL-3.0.
Commercial enterprise add-ons, hosting, support and training may be offered separately by the copyright holder.
Contributions require agreement to [CONTRIBUTING.md](CONTRIBUTING.md) so that dual licensing remains possible.

Third-party components: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). *PELORUS* is a working title pending trademark clearance.
Demo data is synthetic; any resemblance to real hosts, people or organisations is coincidental.
