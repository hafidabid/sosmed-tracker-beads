# Nicslab Social Media Tracker

Production migration of the localStorage prototype to a full-stack app: **React + Vite + TypeScript (strict) + Supabase** (Postgres, Auth, RLS, Realtime), with a prototype-faithful UI built on shadcn primitives.

Six modules: **Dashboard, Board (Kanban), Planner, Calendar, Ideas, Settings**.

## Prerequisites

- Node 18+
- A Supabase project (configure it via [`docs/supabase.md`](docs/supabase.md) before running)

## Setup

```bash
cp .env.example .env       # fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
npm install
```

Then configure Supabase (schema, RLS, signup trigger, realtime, auth) by following [`docs/supabase.md`](docs/supabase.md).

## Develop

```bash
npm run dev              # Vite dev server at http://localhost:5173
npm run typecheck        # tsc --noEmit (app + node configs)
npm run lint             # eslint
```

## Test

```bash
npm run test             # Vitest watch (offline unit/component tests)
npm run test:coverage    # one-shot run + 85% line/statement coverage gate
npm run test:integration # DB-backed integration tests (needs a Supabase test instance — see below)
npm run e2e              # Playwright end-to-end (needs the app + Supabase running)
```

**Integration & E2E tests need a real Supabase instance.** They auto-skip when the required env vars are unset, so `npm run test` / `npm run test:coverage` stay green offline. To run them, set `SUPABASE_TEST_URL`, `SUPABASE_TEST_ANON_KEY`, and the test user credentials (see the header comments in `*.integration.test.ts` and `e2e/`).

## Docker

```bash
docker compose up --build      # builds the app, serves it at http://localhost:8080
```

VITE values are read from `.env` at build time. The container serves the static build via nginx with SPA routing. See `docker-compose.yml` for the local-Supabase option.

## Project layout

See [`AGENTS.md`](AGENTS.md) for the full directory map, conventions, and where each concern lives. Heavy-logic folders carry their own `AGENTS.md` (`src/features/data`, `src/features/planner`, `src/features/kanban`, `src/features/dashboard`).

- Plan & requirements: `docs/plans/`, `docs/brainstorms/`
- Supabase setup runbook: `docs/supabase.md`
