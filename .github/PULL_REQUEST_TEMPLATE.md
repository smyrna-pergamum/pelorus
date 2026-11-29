## Summary / Özet

<!-- What changes and why. Link the issue: Closes #123 -->

## Type / Tür
- [ ] feat  - [ ] fix  - [ ] refactor  - [ ] docs  - [ ] test  - [ ] chore  - [ ] perf  - [ ] ci

## Module(s) / Modül(ler)
<!-- e.g. case_management, evidence_management, agent, web -->

## Definition of Done / Tamamlanma kriterleri
- [ ] Tests added/updated; `cargo test --workspace` and `npm test` pass
- [ ] `cargo clippy -- -D warnings` and `cargo fmt --check` pass
- [ ] Tenant isolation considered (every query scoped by `tenant_id`)
- [ ] RBAC permission + module entitlement enforced server-side for new endpoints
- [ ] Audit record written for every state-changing operation
- [ ] No secrets, tokens or evidence samples committed
- [ ] New third-party dependency? Licence checked against ADR-005 (`cargo deny check licenses`)
- [ ] Docs updated in **both** `docs/en` and `docs/tr` (if behaviour or architecture changed)
- [ ] Migration is additive / reversible where safe

## Security notes / Güvenlik notları
<!-- Input validation, authz, evidence integrity, data exposure. "None" is a valid answer. -->

## Test plan / Test planı
- [ ] ...
