# Development fixtures / Geliştirme verileri

`dev-tokens.json` holds **SHA-256 hashes** of development bearer tokens.
The API refuses this file when `PELORUS_ENV=production`.

| Token | Role | Tenant |
|---|---|---|
| `dev-commander` | incident_commander | A |
| `dev-analyst` | dfir_analyst | A |
| `dev-auditor` | auditor | A |
| `dev-tenant-b` | dfir_analyst | B |

TR: Bu dosya yalnızca geliştirme içindir; token'lar düz metin değil hash olarak saklanır. Üretimde OIDC (CT-011) kullanılır.
