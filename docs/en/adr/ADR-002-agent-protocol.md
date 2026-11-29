# ADR-002 — Agent protocol: outbound mTLS + signed task envelopes

* **Status:** Accepted · 2026-11-29 (verification logic implemented; transport in Sprint 2)
* 🇹🇷 [Türkçe](../../tr/adr/ADR-002-agent-protocol.md)

## Context
Agents run on endpoints that may already be compromised, inside networks that forbid inbound
connections. A DFIR agent that can be driven by a rogue server is itself a perfect attack tool.

## Decision
* Agents connect **outbound** only: gRPC bidirectional stream over HTTP/2 with mutual TLS (rustls).
* Enrollment: one-time token + CSR → per-endpoint client certificate + trusted task-signing keys.
* Tasks are `TaskEnvelope`s signed with **Ed25519** over a **canonical length-prefixed byte encoding**
  with a domain tag (`PELORUS-TASK-ENVELOPE-V1`) — independent of protobuf/JSON encoders.
* The agent verifies: key → payload hash → signature → endpoint + tenant binding → time window +
  max lifetime → capability allow-list → approval id (deep/response) → replay (task id + nonce).
* **No arbitrary command execution task exists.** Only defined collection tasks.
* Evidence upload: resumable HTTPS after an `EvidenceOffer` with a signed manifest.

## Consequences
+ A stolen network position or TLS interception alone cannot task an agent.
+ Replay window is bounded by expiry; the replay guard is persisted in the agent spool (Sprint 2).
− Key management (rotation, revocation) must be operated; covered by CT-020/CT-024.
