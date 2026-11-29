# ADR-006 — Web application as the analyst client

* **Status:** Accepted · 2026-11-29 (supersedes the earlier Tauri desktop plan)
* 🇹🇷 [Türkçe](../../tr/adr/ADR-006-web-application.md)

## Context
The initial roadmap proposed a Tauri desktop "Analyst Workstation". Enterprise customers expect
zero-install access, central updates, SSO and use by many analysts across sites and tenants.

## Decision
* The analyst and admin clients are a **web application**: React 19 + TypeScript + Vite + TanStack Query.
* Served from the **same origin** as the API (nginx reverse proxy in containers, Vite proxy in dev):
  no CORS surface, first-party cookies possible.
* Authentication: OIDC Authorization Code + **PKCE** in the browser (CT-011); v0.1 uses development
  tokens kept in session storage only.
* Security headers: strict CSP (`script-src 'self'`), `frame-ancestors 'none'`, no third-party scripts or fonts.
* UI is bilingual (EN/TR) from day one; dark/light themes via CSS tokens.
* Live status via Server-Sent Events (collection progress) — no WebSocket dependency in v0.x.
* A desktop wrapper may be added later for air-gapped field kits; it would reuse the same web build.

## Consequences
+ No client deployment; works on any managed browser; single release train.
− Large evidence files are never handled in the browser; uploads go agent → server, viewing is paged.
