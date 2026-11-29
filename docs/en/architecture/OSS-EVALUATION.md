# Open-Source Evaluation & Reuse Plan

> 🇹🇷 Türkçe: [../../tr/architecture/OSS-EVALUATION.md](../../tr/architecture/OSS-EVALUATION.md) · Policy: [ADR-005](../adr/ADR-005-open-source-licensing.md)

Goal: **save engineering effort** by reusing mature open-source DFIR components, while keeping the
PELORUS core proprietary and sellable. Every component gets one of four integration classes:

| Class | Meaning | Allowed licences |
|---|---|---|
| **A — Embed** | Linked into PELORUS binaries as a library | MIT, Apache-2.0, BSD, ISC, Zlib, MPL-2.0 (enforced by `deny.toml`) |
| **B — Bundle** | Shipped unmodified as a separate container/process next to PELORUS | Permissive; weak copyleft with notices |
| **C — External** | Separate program behind an adapter (CLI/API). Customer-installed or shipped *unmodified* with licence text and source offer, after legal review | AGPL, GPL, custom (VSL) |
| **D — Reference** | Study design / data formats only; no code, no shipping | Any, incl. proprietary |

> ⚠️ Licences below were checked at the time of writing; several are reported by package indexes rather
> than the project's own LICENSE file. **Every class B/C item must be re-verified (LICENSE file + legal
> review) before the first commercial release.** This document is engineering guidance, not legal advice.

## 1. Evaluation matrix

| Capability | Project | Licence | Class | Use in PELORUS | Effort saved |
|---|---|---|---|---|---|
| Endpoint collection, hunting, live response | **Velociraptor** | AGPL-3.0 | C | Collection backend #1 (ADR-004); VQL hunts | ★★★★★ — cross-platform collection from day 1 |
| Endpoint SQL queries | osquery | Apache-2.0 / GPL-2.0 (dual) | B | Inventory + hunting adapter (Apache-2.0 option) | ★★★ |
| Windows artifact targets | KapeFiles target definitions | MIT (verify) | B | Artifact selection lists for collection profiles | ★★ |
| KAPE tool itself | KAPE | Proprietary (Kroll) | D | Reference only | — |
| EVTX parsing | `evtx` crate | MIT / Apache-2.0 | A | Native EVTX parser in analysis worker | ★★★★ |
| Registry parsing | `notatin` | Apache-2.0 | A | Registry hives incl. transaction logs | ★★★★ |
| NTFS $MFT | `mft` crate | MIT / Apache-2.0 | A | MFT parsing, filesystem timeline | ★★★ |
| Pattern scanning | **YARA-X** | BSD-3-Clause | A | Native Rust YARA engine (files, memory dumps) | ★★★★★ |
| Detection rules | Sigma rules | DRL-1.1 | B | Ship rule packs with attribution | ★★★★ |
| Sigma evaluation | own Rust evaluator (or permissive crate after review) | — | A | Sigma → normalised events | ★★ |
| EVTX fast hunting | Hayabusa | AGPL-3.0 (reported) | C | Optional external detection adapter | ★★★ |
| EVTX hunting | Chainsaw | GPL-3.0 | C | Optional external analysis adapter | ★★ |
| Memory forensics | Volatility 3 | Volatility Software License 1.0 | C | Memory worker container, legal review required | ★★★★ |
| Memory forensics | MemProcFS | AGPL-3.0 | C | Alternative memory engine | ★★ |
| Disk / filesystem | The Sleuth Kit | IPL-1.0 / CPL / GPL mix | C | Disk worker container | ★★★ |
| Super-timeline | Plaso | Apache-2.0 | B | Timeline worker container | ★★★★ |
| Timeline UI | Timesketch | Apache-2.0 | B | Optional export / integration | ★★ |
| Capability detection | capa | Apache-2.0 | B | Malware static-analysis worker | ★★ |
| Network metadata | Zeek | BSD-3-Clause | B | Network worker | ★★★★ |
| Network IDS | Suricata | GPL-2.0 | C | Unmodified IDS container | ★★★ |
| Threat intel platform | OpenCTI | Apache-2.0 (community) | B/C | API integration | ★★★ |
| Threat intel sharing | MISP | AGPL-3.0 | C | API integration only | ★★★ |
| Case platform | TheHive 5 | Commercial (StrangeBee) | C | Optional API integration | ★ |
| ATT&CK knowledge base | MITRE ATT&CK STIX data | ATT&CK Terms of Use | B | Technique catalogue, attribution | ★★★ |
| Identity / SSO | Keycloak | Apache-2.0 | B | Default IdP for on-prem | ★★★★★ |
| Search | OpenSearch | Apache-2.0 | B | Event + detection store | ★★★★ |
| Messaging | NATS JetStream | Apache-2.0 | B | Job queue, event bus | ★★★★ |
| Metadata DB | PostgreSQL | PostgreSQL License | B | System of record | ★★★★★ |
| Object storage | MinIO | **AGPL-3.0** | D | **Not bundled.** Any S3 API endpoint is supported | — |
| Object storage | SeaweedFS | Apache-2.0 | B | Default bundled S3 store | ★★★ |
| Cache | Redis ≥ 8 | AGPL-3.0 / RSAL / SSPL | D | **Not bundled** | — |
| Cache | Valkey | BSD-3-Clause | B | Optional cache / rate-limit store | ★★ |
| LLM serving | vLLM | Apache-2.0 | B | GPU inference worker | ★★★★ |
| LLM serving | Ollama | MIT | B | Small / single-GPU deployments | ★★★ |
| LLM weights | per model (Qwen, Mistral: Apache-2.0; Llama: community licence) | varies | B/D | Choose per customer; record licence per model | — |
| Observability | OpenTelemetry, Prometheus | Apache-2.0 | A/B | Tracing + metrics | ★★★ |
| Observability | Grafana, Loki | AGPL-3.0 | C | Operator-side tools, not part of the product | ★★ |
| Web UI | React, TanStack Query, Vite | MIT | A | Analyst web application | ★★★★ |

## 2. What we build ourselves (the product value)

Open source covers acquisition and specialised parsing. PELORUS owns:

1. **Unified data model** — normalised events, entities, detections with provenance.
2. **Evidence management** — signed manifests, custody, immutability, retention.
3. **Orchestration** — policy-driven, approved, signed tasks across two collection backends.
4. **Module runtime + licensing** — the commercial packaging engine.
5. **Multi-tenancy, RBAC, audit** — enterprise controls missing from most DFIR tools.
6. **Correlation, investigation workflow, reporting** — one analyst experience across all engines.
7. **Supervised AI** — evidence-grounded, tool-restricted, audited.

## 3. Velociraptor in detail (ADR-004)

* **Why:** mature, battle-tested, cross-platform (Windows/Linux/macOS) agent with a huge artifact
  exchange. Using it as backend #1 removes ~3 sprints of agent work from the critical path.
* **How:** `integrations/velociraptor` (`pelorus-velociraptor` crate) invokes the upstream
  `velociraptor` binary with an API-client config (mTLS) — `query --format jsonl --env K=V "<static VQL>"`.
  No Velociraptor source, protobuf or artifact YAML is copied into this repository.
* **Mapping:** PELORUS artifact ids → Velociraptor artifact names per OS (`artifacts.rs`), verified at deployment.
* **Evidence:** raw result rows are stored verbatim as evidence with a manifest whose
  `acquisition_method = "velociraptor"`; normalisation happens in the analysis worker.
* **Endpoint inventory:** Velociraptor clients appear as endpoints with `backend = 'velociraptor'`.
* **Later (v0.6):** response actions (isolation, quarantine) executed through Velociraptor only after PELORUS approval.
* **Licence duties:** run unmodified; when PELORUS ships the binary, include its licence and a source offer;
  if Velociraptor is ever modified, those modifications are published under AGPL-3.0.

## 4. Decision log for reuse candidates

| Rejected / deferred | Reason |
|---|---|
| Tauri desktop client | Replaced by the web application (ADR-006) |
| Linking pySigma | Python + LGPL in the Rust core; evaluate a native evaluator instead |
| MinIO as default store | AGPL-3.0 and community-edition changes; S3 API keeps it optional for customers |
| Redis as default | Licence change; Valkey is a drop-in alternative |
| Graph database in v0.x | Not justified before measured correlation needs |
