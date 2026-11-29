# ADR-001 — Modular monolith with licensable modules and independent workers

* **Status:** Accepted · 2026-11-29
* 🇹🇷 [Türkçe](../../tr/adr/ADR-001-modular-monolith.md)

## Context
PELORUS must be one product that can be sold module by module (SMB → enterprise), developed
incrementally by a small team, and later scaled to hundreds of thousands of endpoints. Classic
microservices add operational cost before there is a scaling need; a plain monolith makes module
licensing and later extraction hard.

## Decision
* **Control plane:** one Rust process (`pelorus-api`) hosting domain modules with strict boundaries
  (own tables, public commands/queries, versioned events via transactional outbox).
* **Module catalogue as code:** `modules/<id>/module.yaml`; validated at start-up (unknown deps,
  cycles, layer violations rejected); activation resolved from the signed license.
* **Routers composed per active module**; every protected route still checks the entitlement.
* **Data plane:** CPU/GPU/IO-heavy work in stateless workers fed by NATS JetStream, deployable independently.
* **Control/data plane split:** management, evidence metadata and audit survive worker outages.

## Consequences
+ Simple deployment for small customers; same code scales out by adding workers.
+ Modules can be extracted to services later without rewriting domain logic.
− Discipline needed: no cross-module table access (enforced by review now, tooling later).
