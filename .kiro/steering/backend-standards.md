---
inclusion: fileMatch
fileMatchPattern: "frontend/{server,migrations}/**"
description: "Server (Hono) and Amplify backend (Postgres migrations) conventions"
---

# Backend Development Standards

## Stack

- **Amplify Gen 3 backend**: managed Postgres + PostgREST-compatible Data API
- **Server**: Node.js + Hono (`@hono/node-server`), TypeScript compiled by `tsconfig.server.json` to `server-dist/`
- Deployed by `@aws-amplifygen3/adapter-nodejs` (`--route /api --static-dir dist`, see `frontend/amplify.jsonc`)

## Server (`frontend/server/`)

```
server/
├── index.ts   # entrypoint: listens on process.env.HOST / PORT when loaded
├── app.ts     # createApp(): Hono routes under /api/v1
└── tmdb.ts    # TMDB client
```

- All routes go under `/api/v1` (`new Hono().basePath("/api/v1")`).
- Keep `createApp()` free of side effects and dependencies injectable (`createApp({ tmdb })`), so tests call `app.request(...)` without a network.
- External HTTP calls use `fetch` with a timeout (`AbortSignal.timeout`), injectable via options.
- Map external failures to typed errors (`TMDBError`) and HTTP status codes: 400 invalid input, 401, 404, 502 upstream error, 504 timeout, 500 unexpected.
- Validate path/query input at the route (length, emptiness) before calling upstream.
- Imports between server files use the `.js` extension (NodeNext ESM).
- Secrets come from `process.env` at runtime and are set with `aws amplifygen3 var set NAME --secret -e <env>`. Never hardcode them or expose them through `VITE_*` / Vite `define`.
- Same-origin with the site: no CORS configuration.

## Database (`frontend/migrations/`)

- Schema changes are **new** files created with `aws amplifygen3 local migration create --description "..."`. Never edit an applied migration (`checksum_mismatch`), and do not re-run `scripts/build-migrations.py` over existing files.
- Tables live in `public`. Never create objects in `amplify` or `auth`.
- Every new table in the same migration: `grant` for the roles that need it, `enable row level security`, and policies. Graph tables are public read-only: `select` policy for `anon, authenticated`, no write grants.
- Never fix access by disabling RLS or with `SECURITY DEFINER` in `public`.
- `deploy` applies destructive SQL (`drop`, `truncate`, `delete`) without asking: call it out before deploying.
- Graph model: `nodes(id, label 'Ator'|'Novela', name)`, `edges(id, source_id, target_id, label 'ACTED_IN', personagem)`; treat edges as undirected when traversing.
- The Data API returns at most 1,000 rows per read: paginate with `order` + `range`.

## Testing

- Vitest, from `frontend/`: `npm run test`.
- Server tests: `server/*.test.ts`, `// @vitest-environment node`, mocked `fetch`.
- Migrations: apply locally (`aws amplifygen3 local migration apply`) and check access as `anon` through the Data API with key `hpk_v1.local`.

## Build & Run

```bash
cd frontend
aws amplifygen3 local run                  # local backend + Vite (Docker, or Podman via DOCKER_HOST)
TMDB_API_TOKEN=... npm run dev:server      # server on :8000, proxied by Vite at /api
npm run build                              # tsc + vite + server
```

## Deployment

- `aws amplifygen3 deploy` → `preview`; `-e production` only after preview is checked.
- Push to `main` deploys `production` via `.github/workflows/main.yml` (OIDC role in `vars.AWS_DEPLOY_ROLE_ARN`).
- Health check: `GET /api/v1/health`.
