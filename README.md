# ADA — Autonomous Database Architect

**From business requirements to autonomous database engineering.**

ADA is a frontend for an AI-native, vendor-neutral database engineering control plane. This repository is a research-demo frontend: **there is no backend**, and every metric, connection, migration and deployment shown is simulated and labelled as such in the UI.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run lint
npm run typecheck  # tsc --noEmit (project references)
npm run build      # typecheck + production build to dist/
npm run preview    # serve dist/
npm run test       # unit and component tests (Vitest + Testing Library)
npm run test:e2e   # end-to-end tests (Playwright, starts its own dev server)
npm run test:all   # lint + typecheck + unit + e2e
```

Node 20.19+ required (`.nvmrc` pins 24, which CI uses).

## The five pillars and where they live

| Pillar | Route | What it shows |
| --- | --- | --- |
| DBIR (Database Intermediate Representation) | `/dbir` | Interactive entity graph (select, search, domain filter, zoom, minimap), entity inspector (attributes, types, PK/FK, cardinality, ownership, workload, consistency, classification, residency, placement, indexes, partitions, versions, lineage) and formatted JSON with export |
| Intelligent multi-database placement | `/placement` | Entity→engine flow across 15 engines, transparent weighted scorecard, hard constraints that override weights, alternatives radar comparison, engine catalogue |
| Requirements-to-deployment compiler | `/compiler` | Staged pipeline with status, input, output, warnings and errors; re-run animation; artifact explorer (DDL, NoSQL schemas, migrations, API and event contracts, tests, infrastructure, metadata); deployment blocked and dry-run only |
| Verified dynamic binding | `/binding` | Logical→physical graph, registry, version history, audit events, resolution console that fails closed for missing, pending, revoked, unauthorised or cross-operator requests |
| Closed-loop optimisation | `/optimization` | Metrics, evidence-backed recommendations with risk and confidence, the Observe → … → Verify → Rollback loop with confirmations, before/after comparison, history |

Also: Overview (`/`) with KPIs and the clickable pipeline, AI Database Architect studio (`/architect`), Connectors, Governance, Observability and Architecture History.

## Architecture

```
src/
  types/domain.ts          Typed contracts shared by UI and services
  services/
    contracts.ts           AdaService interface — the only seam to any backend
    index.ts               Selects the implementation (demo today)
    demo/                  Demo implementation + scenario data
      demoService.ts       Simulated latency, session-local state, fail-closed resolver
      scenario.ts          Vehicle Inspection Management System DBIR (15 entities, 17 relationships)
      engines.ts           15-engine catalogue with illustrative 0–10 ratings
      placementModel.ts    Weighted scoring + hard constraints
      extraction.ts        Rule-based requirements extraction (no LLM)
      artifacts.ts         Generated artifact samples
      fixtures.ts          Compiler run, bindings, recommendations, connectors, policies, telemetry, history
  components/              UI kit (primitives, code block, dialogs), layout shell, graph nodes
  pages/                   One file per route
```

Pages import data only through `ada` from `src/services`. To connect a real backend, implement `AdaService` (for example an HTTP client) and select it in `src/services/index.ts`.

## Demo mode — what is simulated

- **Scenario:** Vehicle Inspection Management System — ~10M inspection records (scenario input), multiple transport operators, operator-level access, real-time status, historical analytics, high availability, 7-year retention, tamper-evident audit.
- **Requirements extraction** is a rule-based keyword match against the scenario vocabulary. No language model is called.
- **Engine ratings** are coarse illustrative judgements, not benchmarks.
- **Metrics, health, traces, before/after numbers** are generated demo values.
- **Connectors** never connect. "Run connection check" makes no network call and says so. Credentials are masked placeholders; connectors hold only secret references (e.g. `env:ADA_PG_CORE_DSN`).
- **Deployments, approvals, rollbacks, revocations and restores** only change in-memory session state or show a simulated result. State resets on reload.
- **Sample data** uses anonymised operators (`op-7f3a`, …), pseudonymous inspectors (`INSP-0412`) and hashed vehicle identifiers. No real personal data.
- Items needing confirmation are marked `[CONFIRM: …]` (for example statutory retention periods).

## Tests

**Unit and component (Vitest, jsdom) — 62 tests**

- `src/services/demo/placementModel.test.ts`: expected placement for all 15 entities, chosen engine always passes hard constraints, Spanner excluded by NFR-07 despite the higher weighted score, each constraint (C1, C2, GOV-03, GOV-05, NFR-07), score formula and ranges.
- `src/services/demo/extraction.test.ts`: entities, workload figures and NFRs from the sample brief, `[CONFIRM]` placeholders, behaviour on edited and unrelated briefs.
- `src/services/demo/demoService.test.ts`: binding resolution fails closed (missing, empty, pending, revoked, unknown principal, wrong role, cross-operator) and never returns a physical target on denial; every resolution is audited; optimisation stage changes; connector checks are always simulated; connectors hold only `env:` secret references; returned data is copied.
- `src/components/ui/components.test.tsx`: demo badge, tabs, loading/error/retry states, confirm dialog (Cancel focused by default, Escape cancels).
- `src/pages/Architect.test.tsx`: staged extraction, empty brief, no-entities empty state.

**End-to-end (Playwright) — 46 tests**, desktop (1440×900) and mobile (Pixel 7):

- `e2e/navigation.spec.ts`: every route via the sidebar with breadcrumb, a visible demo label and no console errors; 404 page; pipeline links; Ctrl+K search; sidebar collapse; no horizontal overflow at desktop width.
- `e2e/workflows.spec.ts`: architect extraction, DBIR selection/filter/search/JSON, placement override and scorecard, compiler re-run with deployment kept blocked, artifact tabs, six binding resolution cases, revoke confirmation, full optimisation loop with cancel/approve/deploy/rollback, connectors, governance filter, alert acknowledgement, history restore.
- `e2e/mobile.spec.ts`: drawer navigation and no horizontal overflow on every route.

Playwright uses the locally installed Microsoft Edge (`channel: msedge`), so no browser download is needed. To use Playwright's bundled Chromium instead (for example in CI), run `npx playwright install chromium` and set `PW_CHANNEL=chromium`. Stop any running `npm run dev` first: Vite refuses a second dev server for the same project.

## Continuous integration

`.github/workflows/ci.yml` runs on pushes to `main`, on pull requests and on manual dispatch, on `ubuntu-latest` with Node from `.nvmrc`:

- **checks:** `npm ci`, lint, typecheck, unit tests, production build; uploads `dist/` as an artifact (7 days).
- **e2e:** installs Playwright's bundled Chromium (cached by Playwright version), runs the end-to-end suite with `PW_CHANNEL=chromium`, and uploads the HTML report and traces (14 days).

The workflow uses no secrets, has read-only repository permissions, pins every action to a commit SHA and cancels superseded pull-request runs. Runs are listed under the repository's Actions tab on GitHub.

## Deployment

Live demo: **https://ada-control-plane-shreya-60a6.vercel.app** (all data simulated).

Hosted on Vercel, linked to this repository. Every push to `main` redeploys the public site; preview deployments from other branches and pull requests require a Vercel sign-in. `vercel.json` sets the build (`npm ci`, `npm run build`, output `dist/`), rewrites all routes to `index.html` for client-side routing, and adds security headers including `X-Robots-Tag: noindex`.

## Design

Dark theme (bg `#080B12`, panel `#151C2B`, accent `#8B7CFF`, accent2 `#36CFC9`), Inter and JetBrains Mono, fine borders, restrained radii. Motion respects `prefers-reduced-motion` (Motion `reducedMotion="user"` plus a CSS override). Responsive sidebar shell with a mobile drawer, breadcrumbs, Ctrl/⌘+K search across pages, entities and engines, tooltips, loading, empty and error states, and confirmation dialogs for dangerous actions.

## Stack (exact versions pinned in package.json)

Vite, React 19, TypeScript (strict), Tailwind CSS 4, React Router, React Flow (`@xyflow/react`), Recharts, Motion, Lucide, prism-react-renderer.

## Known limitations

- No backend, persistence, authentication or real AI; all of it is simulated behind `AdaService`.
- Requirements extraction only recognises the sample scenario's vocabulary.
- DBIR graph layout is fixed for the sample scenario; new entities would need an auto-layout.
- Tests cover the demo service and UI flows; there is no backend to test against yet.