# Interface Modes & Brand

> 🇹🇷 Türkçe: [../../tr/design/UI-MODES.md](../../tr/design/UI-MODES.md) · Client decision: [ADR-006](../adr/ADR-006-web-application.md)

## 1. Concept

PELORUS ships **eight interface modes**. Each mode is a pair:

* a **workspace** — the screen layout built for one kind of work, and
* a **style** — a token set (colours, type, radius, density) in `apps/web/src/styles/modes.css`,
  selected by `<html data-style="…">`.

By default each workspace opens in its own style (*Style: per workspace*). The top-bar selector — or the
**Settings** menu (gear, top right: style, density, language, account, demo reset, about) — can pin any
one style for the whole application; the choice is stored per browser (`localStorage`, non-critical).
Components never hard-code colours — they read tokens — so every workspace works in every style.

| # | Mode | Workspace route | Style character | Primary use | Data today |
|---|---|---|---|---|---|
| 1 | SOC Command Center | `#/soc` | dark navy / anthracite, brass alerts, large KPIs | Dashboard, SOC, incident overview | cases live, rest demo |
| 2 | Digital Forensics Workstation | `#/forensics` | graphite, dense multi-panel, amber + blue | Evidence, file and memory analysis | demo |
| 3 | Investigation Graph | `#/graph` | deep midnight, cyan / violet, dotted canvas | Threat hunting, process explorer, correlation | demo |
| 4 | Enterprise Case Management | `#/cases` | calm corporate light, navy sidebar | Cases, incident management, reports | **live API** |
| 5 | Technical Analyst / Terminal | `#/terminal` | phosphor on black, monospace everywhere | Event-log analysis, live triage, search | demo |
| 6 | Clean Enterprise Light | `#/light` | white, hairlines, low density | Management, reports, compliance | demo |
| 7 | Timeline Investigation | `#/timeline` | near-black blue, luminous lanes | Timeline, incident reconstruction | demo |
| 8 | AI Investigation Workspace | `#/ai` | indigo slate, violet + cyan | Supervised AI investigation | demo (local, deterministic) |

"Demo" workspaces render the synthetic incident in `apps/web/src/demo/data.ts` and carry a **DEMO** badge.
Each is wired to its backend module as that module lands (see ROADMAP).

## 2. Workspace contracts

* **SOC** — KPI row with sparklines; detection trend; severity distribution (*severity ≠ confidence*);
  streaming event feed; fleet grid showing which collection backend (native agent / Velociraptor) serves each host.
* **Forensics** — evidence tree by kind → read-only analysis canvas (Hex / Strings / Parsed with YARA-X verdict)
  → metadata, manifest signature state and chain of custody → bottom timeline strip.
* **Graph** — typed nodes (user, host, process, file, network, IOC, ATT&CK technique), drag to rearrange,
  kind filters, focus highlights neighbours, side panel with relations and provenance.
* **Cases** — register with SLA (critical 4 h, high 24 h, medium 72 h, low 7 d), lifecycle stepper,
  privileged close / re-open (`case.close`), linked evidence and reports.
* **Terminal** — query language `field:value` (level, host, provider, channel, user, id; repeated keys OR,
  different keys AND) plus free text; JSON / XML / CSV renderings; nothing is executed on endpoints.
* **Light** — management KPIs, report library, compliance posture as *evidence coverage, not certification*.
* **Timeline** — five lanes (process, user, network, file, system/registry), range zoom, replay cursor,
  correlation of events sharing an attack-chain id; original timestamps kept beside UTC.
* **AI** — context = selected evidence; every answer cites evidence ids or refuses for insufficient context;
  findings with confidence; L1/L2 recommendations need explicit approval and are recorded in an audit list.

## 3. Brand

The emblem is a stylised **pelorus** — the bearing instrument the product is named after:

* graduated **bearing ring** (36 ticks, brass cardinal marks) — measurement and rigour,
* **alidade** (sighting vane) at −38° — taking a bearing on an incident,
* four-point **rose** with a brass north point — direction for the responder.

| Token | Value |
|---|---|
| Navy (field) | `#16305a` → `#0a1426` |
| Brass (accent) | `#f6cf7a` → `#b9822b` |
| Steel (rose) | `#e9f1fb` → `#9fb4cf` |

Assets (all generated from `apps/web/public/pelorus.svg`, `npm run icons`):

| File | Use |
|---|---|
| `pelorus.svg` | emblem, SVG favicon, in-app (`ui/Emblem.tsx`) |
| `pelorus-logo.svg` / `pelorus-logo-dark.svg` | wordmark for light / dark backgrounds |
| `favicon.ico`, `favicon-32.png` | legacy favicons |
| `apple-touch-icon.png` (180) | iOS home screen |
| `icon-192.png`, `icon-512.png` + `manifest.webmanifest` | installable web app |

## 4. Accessibility & quality bar

Keyboard reachable controls, visible focus rings, `aria-*` on charts / meters / tabs, colour never the only
signal (labels on every pill), `prefers-reduced-motion` honoured, no horizontal scroll at 375 px, strict CSP
(no third-party scripts or fonts). Unit tests cover routing, the demo client, SLA maths, the log query
language, graph helpers, hex rendering and the AI demo's citation contract.

## 5. Public demo

`npm run build:demo` (`vite build --mode demo`) produces a static build with the in-browser client
(`src/api/demo.ts`). `.github/workflows/pages.yml` publishes it to GitHub Pages on every change to `apps/web`.
