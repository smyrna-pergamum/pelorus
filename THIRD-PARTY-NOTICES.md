# Third-Party Notices / Üçüncü Taraf Bildirimleri

Policy: [ADR-005](docs/en/adr/ADR-005-open-source-licensing.md). Linked Rust dependencies are checked
by `cargo deny check licenses`; their full list is generated for each release (`cargo about`, CT-009).

## Linked libraries (class A) — selection

| Component | Licence | Use |
|---|---|---|
| axum, tokio, tower, tower-http | MIT | HTTP server |
| serde, serde_json | MIT / Apache-2.0 | Serialisation |
| serde_yaml_ng | MIT | Module manifests |
| sqlx | MIT / Apache-2.0 | PostgreSQL access |
| ed25519-dalek, sha2 | BSD-3-Clause / MIT / Apache-2.0 | Signatures, hashing |
| uuid, chrono, thiserror, tracing | MIT / Apache-2.0 | Utilities |
| sysinfo | MIT | Agent process collection |
| clap | MIT / Apache-2.0 | Agent CLI |
| react, react-dom, @tanstack/react-query | MIT | Web application |

## Bundled programs (class B) — dev/pilot compose

| Component | Licence | Notes |
|---|---|---|
| PostgreSQL | PostgreSQL License | Unmodified image |
| NATS Server | Apache-2.0 | Unmodified image |
| SeaweedFS | Apache-2.0 | Unmodified image |
| OpenSearch (optional) | Apache-2.0 | Unmodified image |
| Keycloak (optional) | Apache-2.0 | Unmodified image |
| nginx (unprivileged image) | BSD-2-Clause | Unmodified image |

## External programs (class C) — not distributed in this repository

| Component | Licence | Integration |
|---|---|---|
| Velociraptor | AGPL-3.0 | Separate, unmodified program; API client across a process boundary (ADR-004). If PELORUS distributes the binary, its licence text and a source offer accompany it. |
