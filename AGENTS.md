# AGENTS.md — Nicslab Social Media Tracker

Knowledge map for AI agents working this repo. Read this first; it tells you **where things live and which conventions are load-bearing** so you can navigate with minimal file reads. Heavy-logic directories carry their own `AGENTS.md` (linked below) — open those instead of re-reading source when you need the logic contract.

> **Status:** greenfield build in progress. The structure below is the planned layout (see `docs/plans/2026-06-12-001-feat-socmed-tracker-production-plan.md`). Update this file as units land — it is the source of truth for conventions.

---

## What this app is

Production migration of a localStorage React prototype into a multi-tenant social-media content tracker. Six modules: **Dashboard, Board (Kanban), Planner, Calendar, Ideas, Settings**. Stack: **React + Vite + TypeScript (strict) + Supabase (Postgres/Auth/RLS/Realtime) + Tailwind + shadcn primitives**.

- Behavioral source of truth: `docs/prototype.html`
- Architecture source: `docs/specs.md`
- Requirements: `docs/brainstorms/2026-06-12-socmed-tracker-production-requirements.md`
- Implementation plan: `docs/plans/2026-06-12-001-feat-socmed-tracker-production-plan.md`
- Supabase setup runbook: `docs/supabase.md`

---

## Non-negotiable conventions

1. **Every data query filters by `workspace_id`.** Data is workspace-scoped, not user-scoped. RLS is the backstop, but the UI must scope too. A missing filter is a bug even if RLS hides the rows.
2. **Never put the Supabase secret key in client code.** Only `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY` (new key naming) reach the browser.
3. **Server state → React Query. UI filter state → Zustand (`src/stores/filterStore.ts`). Session → React Context (`src/features/auth`).** Don't mix these.
4. **`planner_posts.post_month` is derived from `post_date` on every write.** Filters key on month name; keep them in sync.
5. **`Multiple` platform = `ideas.platform_id IS NULL`.** `planner_posts.platform_id` is required; resolve `Multiple` → first workspace platform on promotion.
6. **Status set is `Planned | In Progress | On Hold | Publish`.** `Idea` is NOT a status — it is the `ideas` table.
7. **Brand-correct primitives only.** Import from `src/components/ui/*` (shadcn wrapped to brand `#0B4A7B`), not raw shadcn. Reproduce the prototype's look; don't restyle to stock shadcn.
8. **Tests ship with the unit.** Coverage gate is **85% lines/statements** (Vitest v8). Feature-bearing code needs real scenarios, not snapshots.
9. **File paths in docs are repo-relative.** Commits are small and atomic — one implementation unit per commit on `main`.

---

## Directory map

| Path | What's there | Has local AGENTS.md |
|---|---|---|
| `src/lib/` | `supabase.ts` (typed client), `constants.ts`, `format.ts`, `platform-style.ts`, `database.types.ts` (generated) | no |
| `src/components/ui/` | shadcn primitives wrapped to brand | no |
| `src/components/` | `AppShell.tsx` (sidebar + mobile tab bar), `ConfirmDialog.tsx`, `Toast.tsx` | no |
| `src/features/auth/` | AuthProvider, login/signup, RequireAuth, `useWorkspace` | no |
| `src/features/data/` | **Shared data layer** — query fns, React Query hooks, realtime, debounce | **yes** → `src/features/data/AGENTS.md` |
| `src/stores/` | Zustand `filterStore` (year/month/platform/metrics) | no |
| `src/features/settings/` | Platforms CRUD + followers tracker | no |
| `src/features/ideas/` | Idea bank CRUD + push-to-planner | no |
| `src/features/planner/` | **Debounced inline table** + `excel/` import/export | **yes** → `src/features/planner/AGENTS.md` |
| `src/features/kanban/` | **dnd-kit board**, promotion/demotion | **yes** → `src/features/kanban/AGENTS.md` |
| `src/features/calendar/` | Month grids + add-content modal | no |
| `src/features/dashboard/` | **Metrics + charts** (`metrics.ts` is pure) | **yes** → `src/features/dashboard/AGENTS.md` |
| `supabase/` | `migrations/`, `seed.sql`, `config.toml` | no — see `docs/supabase.md` |
| `e2e/` | Playwright specs | no |

When you need the **logic contract** for a heavy directory, open its `AGENTS.md` before the source — it summarizes data flow, formulas, and edge cases so you spend fewer tokens.

---

## Where to look for common tasks

| Task | Start here |
|---|---|
| Add/modify a DB table, RLS, or trigger | `docs/supabase.md` + `supabase/migrations/` |
| Read/write app data | `src/features/data/` hooks (never call `supabase` directly from a component) |
| Change a metric/chart formula | `src/features/dashboard/metrics.ts` (+ its AGENTS.md) |
| Excel import/export or the column-shift fix | `src/features/planner/excel/` (+ planner AGENTS.md) |
| Debounced inline editing behavior | `src/features/data/useDebouncedMutation.ts` (+ data AGENTS.md) |
| Drag-and-drop transitions | `src/features/kanban/useKanbanDrop.ts` (+ kanban AGENTS.md) |
| Brand colors / shared formatting / constants | `src/lib/` |
| Auth / current workspace | `src/features/auth/` |

---

## Local AGENTS.md template (for heavy-logic dirs)

When a unit creates a heavy-logic directory, add an `AGENTS.md` next to the code using this shape so the next agent can skip reading source:

```markdown
# AGENTS.md — <feature>

**Purpose:** <one line>

## Files
- `file.ts` — <responsibility>

## Data flow
<inputs → transforms → outputs / which tables, which cache keys>

## Key formulas / invariants
<the math or rules that must not break; cite prototype line refs if ported>

## Edge cases & gotchas
<the things that bite: races, null handling, derived fields>

## Test entry points
<which test files cover what>
```

---

## Commands

```bash
npm run dev            # Vite dev server
npm run test           # Vitest (watch)
npm run test:coverage  # Vitest + coverage gate (85% lines/statements)
npm run e2e            # Playwright
npm run build          # production build
supabase start         # local Supabase stack (see docs/supabase.md)
supabase db reset      # apply migrations + seed
```
