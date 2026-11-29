# ADR-005 — Open-source licensing policy

* **Status:** Accepted · 2026-11-29
* 🇹🇷 [Türkçe](../../tr/adr/ADR-005-open-source-licensing.md)

## Context
We want maximum reuse of open source to save time, but PELORUS is sold as a proprietary product.
Copyleft licences (GPL/AGPL) attached to *linked* code would force PELORUS itself under those terms.

## Decision
1. **Linked code** (anything compiled into PELORUS binaries or bundled into the web app) must be
   permissive: MIT, Apache-2.0, BSD-2/3, ISC, Zlib, Unicode, CDLA-Permissive, MPL-2.0 (file-level).
   Enforced in CI by `cargo deny check licenses` (`deny.toml`) and `npm` licence review.
2. **Copyleft or custom-licence tools** (Velociraptor, Hayabusa, Chainsaw, Volatility 3, Suricata, MISP,
   TSK, MemProcFS) are used **only as separate programs** behind adapters — CLI, API or container —
   unmodified. They are **reference / external** components.
3. Tools that are proprietary (e.g. KAPE) are **reference only**.
4. Every adapter records tool name + version with each result (reproducibility, licence traceability).
5. `THIRD-PARTY-NOTICES.md` lists every shipped component with its licence; updated in the same PR
   that adds the component.
6. Before the first commercial release, an IP lawyer reviews the distribution model for every
   class B/C component (OSS-EVALUATION §1).

## Consequences
+ Clear, automatable rule for engineers; most reuse value preserved.
− Some integrations are slower (process boundary, JSON over CLI/API) than linking would be.
