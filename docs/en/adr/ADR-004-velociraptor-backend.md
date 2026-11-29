# ADR-004 — Velociraptor as the first collection backend (out of process)

* **Status:** Accepted · 2026-11-29 (adapter implemented in `integrations/velociraptor`)
* 🇹🇷 [Türkçe](../../tr/adr/ADR-004-velociraptor-backend.md)

## Context
Building a production-grade cross-platform agent (Windows/Linux/macOS, ETW, NTFS, Unified Log,
signing, updates) takes months. Velociraptor already provides this, with a large artifact exchange,
and is widely trusted by DFIR teams. It is licensed **AGPL-3.0**; PELORUS is proprietary.

## Decision
* PELORUS supports **two collection backends** behind one contract: `velociraptor` and `pelorus-agent`.
* Velociraptor is integrated **only across a process boundary**: PELORUS runs the upstream, unmodified
  `velociraptor` binary as an API client (`--api_config`, mTLS) or talks to its API endpoint.
  No Velociraptor source, generated protobuf code or artifact definitions are copied into this repository.
* VQL text is static; all values are validated (`C.<16 hex>`, `F.<A-Z0-9>`, dotted artifact names) and
  passed as `--env` variables. No shell is used.
* Results are stored verbatim as evidence (`acquisition_method = velociraptor`) with a signed manifest.
* The customer operates the Velociraptor server, or PELORUS deploys the official unmodified binary with
  its licence text and a source offer. Any future modification of Velociraptor would be published under AGPL-3.0.
* Legal review of the distribution model is a release gate (CT-064).

## Consequences
+ Cross-platform collection and hunting available in v0.1; native agent can mature without blocking.
+ Customers already running Velociraptor can adopt PELORUS without redeploying agents.
− Two backends to test; mapping table must be verified against each server's artifact repository.
− Feature parity for response actions depends on Velociraptor capabilities (v0.6).
