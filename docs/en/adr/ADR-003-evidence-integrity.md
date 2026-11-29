# ADR-003 — Evidence integrity: content hash + signed manifest, immutable originals

* **Status:** Accepted · 2026-11-29 (implemented in `pelorus-evidence`, agent and schema)
* 🇹🇷 [Türkçe](../../tr/adr/ADR-003-evidence-integrity.md)

## Context
Findings may be challenged in court or by regulators. We must prove *what* was collected, *from where*,
*when*, *by which tool*, and that nothing changed since.

## Decision
* **SHA-256** over the exact bytes (streamed, 1 MiB chunks, constant memory).
* **Signed manifest (Ed25519):** evidence/tenant/case/endpoint ids, artifact, original name, algorithm,
  digest, size, collection time, acquisition method, collector + version. Signature ≠ hash: the signature
  authenticates the metadata and its origin; the hash authenticates the content.
* Verification = signature check **and** size + hash check (constant-time compare).
* Bytes live in S3-compatible storage (object lock in production); PostgreSQL stores metadata only.
* Evidence rows cannot be deleted (trigger); custody log is append-only; deletion only through a
  retention workflow with approval and audit.
* Agents write evidence files with `create_new` — never overwrite.
* Derived/normalised data is stored separately and references the original Evidence ID.

## Consequences
+ Tampering with bytes, size or metadata (e.g. re-parenting to another case) is detected — covered by tests.
− Key custody for manifest signing keys must be defined per agent (enrollment) and per server.
