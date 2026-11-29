# Software Development Lifecycle

> 🇹🇷 Türkçe: [../../tr/process/SDLC.md](../../tr/process/SDLC.md)

How PELORUS is planned, built, reviewed, released and maintained.

## 1. Planning

* **Roadmap → milestones → epics → issues.** Each CT item is a GitHub issue created from the
  `Task / Görev` template with acceptance criteria. Milestones = releases (v0.1, v0.2, …).
* **Sprints:** 2 weeks. Planning (scope from P0 → P1), mid-sprint check, review/demo, retrospective.
* **Architecture changes** require an ADR in `docs/en/adr` **and** `docs/tr/adr` before implementation.
* **Definition of Ready:** problem, acceptance criteria, module, priority, dependencies known.

## 2. Branching & commits

* Trunk-based: `main` is always releasable and protected (PR + green CI + 1 review; owner review for
  paths in `CODEOWNERS`).
* Short-lived branches: `feat/CT-043-sigma-engine`, `fix/…`, `docs/…`.
* Conventional commits: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`, `perf:`, `ci:`.
* Squash-merge; the PR title becomes the commit message.

## 3. Engineering standards

* **Tests first** for domain logic and security controls (TDD). Coverage target ≥ 80 % for
  `crates/*` and module domain code; every bug fix starts with a failing test.
* Test pyramid: unit (crates) → integration (API + PostgreSQL) → agent tests on 3 OS →
  E2E browser tests (Playwright) for critical flows → forensic validation with known artifacts.
* Rust: `cargo fmt`, `clippy -D warnings`, no `unsafe` (workspace lint `forbid`), no `unwrap` outside tests.
* Immutable domain objects (state transitions return new values).
* Input validation at every boundary (API DTOs with `deny_unknown_fields`, id validation in adapters).
* No secrets in the repository; configuration via environment and secret files.
* Files small and cohesive (200–400 lines typical, 800 max).

## 4. Definition of Done

A change is done when (mirrors the PR template):
1. Acceptance criteria met and demonstrated.
2. Tests added; full CI green (Rust, PostgreSQL integration, 3-OS agent, web, cargo-deny).
3. Tenant isolation, RBAC, entitlement and audit considered for every new endpoint.
4. New dependency licence complies with ADR-005; `THIRD-PARTY-NOTICES.md` updated if shipped.
5. EN and TR docs updated when behaviour or architecture changed.
6. Reviewed and merged.

## 5. Security gates

| Gate | When |
|---|---|
| Threat-model update | New trust boundary, new integration, new data flow |
| `cargo deny` (licences, advisories, sources) + `npm audit` | Every PR |
| Dependabot updates | Weekly |
| Secret scanning + push protection | Repository setting |
| Security review (code-owner) | `crates/evidence-core`, `crates/task-protocol`, `crates/licensing`, `migrations`, `integrations` |
| External pen-test | Before v1.0 |
| Vulnerability disclosure | `SECURITY.md` |

## 6. Versioning & release

* Semantic versioning per product release; modules carry their own manifest versions with a
  compatibility range.
* Release steps: freeze → release branch `release/v0.x` → full test matrix → SBOM + signed images +
  signed agent binaries → release notes (EN/TR) → tag `v0.x.y`.
* Agent updates are signed and support rollback.
* Database migrations are forward-only, additive where possible; destructive changes need a
  two-step migration and an ADR.

## 7. Environments

| Env | Purpose | Data |
|---|---|---|
| local | Developer machine, Compose or `cargo run` + Vite | Synthetic only |
| ci | Automated tests | Synthetic only |
| pilot | Customer pilot, single host | Customer data — production controls apply |
| production | Customer deployment (on-prem / private cloud) | Customer data |

Real evidence or customer data never enters local/CI environments or issues.
