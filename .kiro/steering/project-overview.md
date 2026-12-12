---
inclusion: auto
description: "Project context, architecture, and mandatory testing standards for Conecte os Globais"
---

# Conecte os Globais — Project Context

## What This Project Is

"Conecte os Globais" is an interactive graph-based game inspired by "Six Degrees of Separation". Players connect two randomly selected Brazilian TV actors through their shared participation in telenovelas. The board is rendered with Cytoscape.js.

## Architecture

One **AWS Amplify Gen 3** app (`conecte-os-globais`, config in `frontend/amplify.jsonc`):

- **Frontend**: React 19 + TypeScript + Vite + Cytoscape.js at `frontend/src/`
- **Graph database**: Amplify backend Postgres, tables `public.nodes` and `public.edges`, created and seeded by `frontend/migrations/`. Read by the browser through the Data API (`@aws-amplifygen3/backend-client-js`, publishable key, read-only RLS)
- **Graph queries / pathfinding**: in the browser, on a headless Cytoscape built by `loadGraph()` in `frontend/src/lib/graph.ts`
- **Server**: Node.js + Hono at `frontend/server/`, served under `/api` (TMDB image proxy)
- **External API**: TMDB for actor/telenovela images (`TMDB_API_TOKEN` is an Amplify secret)
- **Scraping**: Scrapy spider at `scrapy/memoriaglobo/`
- **Data source files**: CSVs at `neo4j/` (historical folder name), converted to migrations by `frontend/scripts/build-migrations.py`
- **CI/CD**: `.github/workflows/main.yml` (tests on PR, deploy to `production` on push to `main`)

## Key Directories

| Path | Purpose |
|------|---------|
| `frontend/amplify.jsonc` | Amplify app: build, deploy and backend |
| `frontend/migrations/` | Postgres schema, RLS and graph seed (never edit an applied file) |
| `frontend/src/lib/graph.ts` | Graph loading + Cytoscape headless queries |
| `frontend/src/lib/backend.ts` | Amplify backend client |
| `frontend/src/components/` | React components (GameBoard, TvSet, modals, VideoShowLogo, VsButton). Theme colors are CSS vars `--vs-*` in `src/index.css` |
| `frontend/server/` | Hono API (`/api/v1/health`, `/api/v1/atores/:name`, `/api/v1/novelas/:name`) |
| `docs/` | Full technical documentation |

## Unit Tests — Mandatory on Every Change

Every code change in this project **must** include corresponding unit tests. No feature, bug fix, or refactor is considered complete without tests.

### Rules

- **New features**: write tests that cover the happy path and at least one error/edge case.
- **Bug fixes**: add a test that reproduces the bug before fixing it, ensuring it never regresses.
- **Refactors**: existing tests must keep passing. If behavior changes, update the tests accordingly.
- **Deleted code**: remove or update tests that covered the removed functionality.
- **Never skip tests** to make a change pass. Fix the root cause instead.

### Vitest (all tests live in `frontend/`)

- **Run**: `npm run test` from `frontend/`
- **Browser code**: `frontend/src/tests/` (jsdom; global mocks in `src/tests/setup.ts`)
- **Server code**: `frontend/server/*.test.ts` with `// @vitest-environment node`; call routes with `createApp({ tmdb }).request(...)`
- Build the graph in tests with `setGraphElements()`; never hit the real backend
- Inject a mocked `fetch` into `TMDBClient` — never make real TMDB calls in tests

### Verification

```bash
cd frontend && npm run test && npm run build
```

## Documentation Reference

Full technical documentation is available in `docs/`. Reference #[[file:docs/README.md]] for the index.
