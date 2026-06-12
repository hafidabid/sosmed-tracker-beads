---
title: "feat: Nicslab Social Media Tracker — Production Migration"
type: feat
status: completed
date: 2026-06-12
origin: docs/brainstorms/2026-06-12-socmed-tracker-production-requirements.md
---

# feat: Nicslab Social Media Tracker — Production Migration

## Summary

Build the production Nicslab Social Media Tracker as a greenfield React + Vite + TypeScript (strict) app on Supabase, reproducing the prototype's six modules and iOS/Nicslab look with shadcn primitives underneath. Work is chunked into 14 dependency-ordered units across 3 phases: a sequential foundation (scaffold, Supabase schema/RLS, design system, auth, data+state layer), then 7 independent feature-module slices that parallelize across agents, then Docker + E2E. Each unit lands as one small atomic commit on `main`; tests ship with every feature-bearing unit to hold a ≥85% line/statement coverage gate.

---

## Problem Frame

The tracker exists only as a single-file localStorage prototype (`docs/prototype.html`) — no real accounts, no shared/durable data, no multi-tenant path. The origin requirements doc defines the WHAT (see origin: `docs/brainstorms/2026-06-12-socmed-tracker-production-requirements.md`); this plan defines HOW to build it for parallel agent execution with small, human-reviewable commits, and how to stand up the already-provisioned-but-unconfigured Supabase project.

---

## Requirements

Traced from origin (origin uses the same numbering intent). Coverage target raised to **85%** per the planning request (origin said 80%).

- R1. Six modules at prototype parity: Dashboard, Board (Kanban), Planner, Calendar, Ideas, Settings.
- R2. Supabase Postgres multi-tenant schema keyed on `workspace_id`, with cascade delete on `platform_id`.
- R3. RLS on all data tables via `is_workspace_member(workspace_id)`; cross-workspace access provably denied.
- R4. Email + password auth; signup auto-creates a workspace + membership via DB trigger.
- R5. Single-workspace MVP: no invite/member/switcher UI, but the architecture supports multi-user later.
- R6. Excel template/import (incl. column-shift auto-fix)/export via the `xlsx` npm package.
- R7. Kanban drag & drop (dnd-kit): status moves, Idea→Planner promotion, Planner→Idea demotion.
- R8. Supabase Realtime: workspace-scoped edits propagate live across sessions.
- R9. Debounced inline Planner saving at **1000ms**.
- R10. Prototype-faithful UI (brand `#0B4A7B`, custom Tailwind, mobile bottom-tab + desktop collapsible sidebar); shadcn only for behavior-heavy primitives, restyled to brand.
- R11. Unit + integration tests (Vitest + RTL) ≥85% lines/statements; Playwright E2E happy paths; integration tests run against local Supabase.
- R12. Docker multi-stage build (Vite → nginx) + `docker-compose.yml` wiring app + local Supabase for dev.
- R13. Deliver `docs/supabase.md` setup guide and a structured `AGENTS.md` knowledge map (root + co-located for heavy-logic dirs).

**Origin actors:** A1 (marketing team member / workspace user).
**Origin flows:** F1 (signup→auto-workspace→load app), F2 (plan content across modules), F3 (review analytics on Dashboard), F4 (Idea→Planner promotion), F5 (platform delete cascade).
**Origin acceptance examples:** AE1 (signup creates exactly one workspace + membership), AE2 (RLS denies cross-workspace row access), AE3 (only `Publish` posts count toward Dashboard metrics), AE4 (deleting a platform cascades its ideas/posts/follower rows), AE5 (Idea dragged to a Kanban column becomes a planner post and leaves the Idea bank), AE6 (typing in a Planner cell persists after 1s idle).

---

## Scope Boundaries

- No invite flow, member management UI, or workspace switcher (architecture supports it; UI deferred).
- No roles beyond `member`.
- No OAuth or magic-link auth.
- No real social-platform API integrations, scheduled/auto publishing, or notifications.
- No analytics beyond the prototype's charts; no billing.

### Deferred to Follow-Up Work

- Per-directory `AGENTS.md` for heavy-logic modules are authored **inside their owning unit** as the code lands (not a separate pass), per R13.

---

## Context & Research

### Relevant Code and Patterns

- `docs/prototype.html` — behavioral source of truth. Key logic to port: `calcMetrics`/`chartData`/`platformEngRates` (Dashboard, lines ~340–525), `handleDrop` promotion/demotion (Kanban, ~891–925), `handleFileUpload` column-shift auto-fix (Planner, ~1199–1247), `getPlatformStyle`/`formatNum`/`abbreviateNum` helpers (~67–112), constants `MONTHS/DAYS/YEARS/GOALS/METRICS/KANBAN_COLUMNS` (~47–52).
- `docs/specs.md` — production architecture (schema, RLS helper, cascade rules).
- Existing scaffold: `package.json` (`@supabase/supabase-js` ^2.108), `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` — new key naming), `.gitignore` already ignores `.env`/`dist`.

### Institutional Learnings

- None on disk (`docs/solutions/` absent). First build.

### External References

- Supabase RLS + `auth.uid()` policies; new publishable/secret API keys; Realtime "Postgres Changes" publication membership; `supabase gen types typescript` for strict typing — all consolidated into `docs/supabase.md`.

---

## Key Technical Decisions

- **Prototype wins on behavior; specs win on architecture.** Field conflicts resolve to what the prototype UI needs (see origin Decisions table).
- **`ideas.platform_id` is nullable; `null` represents the prototype's `Multiple`.** `planner_posts.platform_id` is `NOT NULL`; promotion of a `Multiple` idea resolves to the workspace's first platform (mirrors prototype `handleDrop`).
- **Followers split into two tables** — `follower_targets` (yearly target per platform) + `followers_tracking` (monthly actuals) — matching the prototype's Settings table and Dashboard math, not the specs' single per-month-target row.
- **`planner_posts.post_month` stored denormalized**, derived from `post_date` on every write, because all module filters key on month name (prototype behavior).
- **Server state = React Query; UI filter state = Zustand; session = React Context.** Realtime subscriptions invalidate/patch React Query caches.
- **Status set = `Planned, In Progress, On Hold, Publish`** on `planner_posts.status`; `Idea` is not a status — it is the `ideas` table (the Kanban "Idea" column reads from `ideas`).
- **shadcn components are wrapped, not used raw** — a thin `src/components/ui/*` layer restyled to brand tokens so the rest of the app imports brand-correct primitives.
- **Coverage provider: Vitest v8**, thresholds enforced in `vitest.config.ts` and CI; gate = 85% lines + statements.
- **Auth email confirmation disabled** in Supabase Auth settings for hackathon speed (documented in `supabase.md`); re-enabling is a one-toggle change.

---

## Open Questions

### Resolved During Planning

- Source-of-truth conflicts: prototype wins (origin decision).
- Coverage target: 85% (planning request overrides origin's 80%).
- Supabase key naming: use `VITE_SUPABASE_PUBLISHABLE_KEY` (already in `.env`).
- `Multiple` platform: nullable `platform_id` on ideas (above).

### Deferred to Implementation

- Excel import when a row's platform name is unknown to the workspace: create-on-import vs skip-with-warning — decide when wiring U9 against real data; default lean = match by name, skip unmatched rows with a toast count.
- Exact React Query cache-key shape and Realtime patch granularity (per-row vs invalidate-query) — settle in U5 against real payloads.
- Whether the donut/line charts need a lib or stay hand-rolled SVG (prototype is hand-rolled) — default keep SVG; revisit only if a11y testing demands it.

---

## Output Structure

    socmed-planner/
    ├── AGENTS.md                      # root knowledge map (created in this planning step)
    ├── Dockerfile                     # U13
    ├── docker-compose.yml             # U13
    ├── nginx.conf                     # U13
    ├── components.json                # shadcn config (U1)
    ├── index.html                     # U1
    ├── vite.config.ts                 # U1
    ├── vitest.config.ts               # U1 (coverage thresholds)
    ├── playwright.config.ts           # U1
    ├── tailwind.config.ts             # U1
    ├── .env.example                   # U1
    ├── docs/
    │   └── supabase.md                # Supabase setup guide (created in this planning step)
    ├── supabase/
    │   ├── migrations/                # U2 — schema, RLS, helper fn, trigger
    │   ├── seed.sql                   # U2
    │   └── config.toml                # U2 (local CLI)
    ├── src/
    │   ├── main.tsx, App.tsx          # U1 / U3
    │   ├── lib/
    │   │   ├── supabase.ts            # U1 — typed client
    │   │   ├── constants.ts           # U3 — MONTHS/GOALS/etc.
    │   │   ├── format.ts              # U3 — formatNum/abbreviateNum
    │   │   └── database.types.ts      # U2 — generated
    │   ├── components/
    │   │   ├── ui/                    # U3 — shadcn wrappers (Dialog/Select/Toast/…)
    │   │   ├── ConfirmDialog.tsx      # U3
    │   │   └── AppShell.tsx           # U3 — sidebar + bottom-tab nav
    │   ├── features/
    │   │   ├── auth/                  # U4
    │   │   ├── data/                  # U5 — hooks/queries/realtime + AGENTS.md
    │   │   ├── settings/              # U6
    │   │   ├── ideas/                 # U7
    │   │   ├── planner/               # U8 (+ AGENTS.md), Excel U9
    │   │   ├── kanban/                # U10 (+ AGENTS.md)
    │   │   ├── calendar/              # U11
    │   │   └── dashboard/             # U12 (+ AGENTS.md)
    │   ├── stores/                    # U5 — Zustand filter store
    │   └── test/                      # U1 — setup, supabase test helpers
    └── e2e/                           # U14 — Playwright specs

---

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

**Data model (ERD):**

```mermaid
erDiagram
    workspaces ||--o{ workspace_members : has
    workspaces ||--o{ platforms : owns
    workspaces ||--o{ ideas : owns
    workspaces ||--o{ planner_posts : owns
    workspaces ||--o{ follower_targets : owns
    workspaces ||--o{ followers_tracking : owns
    platforms ||--o{ ideas : "tagged (nullable=Multiple)"
    platforms ||--o{ planner_posts : "tagged (NOT NULL)"
    platforms ||--o{ follower_targets : "per year"
    platforms ||--o{ followers_tracking : "per month"
    auth_users ||--o{ workspace_members : "member of"
```

**Unit dependency graph (what unblocks parallel work):**

```mermaid
graph TD
    U1[U1 Scaffold & tooling] --> U2[U2 Supabase schema/RLS + supabase.md]
    U1 --> U3[U3 Design system + AppShell]
    U2 --> U4[U4 Auth + workspace resolution]
    U3 --> U4
    U2 --> U5[U5 Data & state layer]
    U4 --> U5
    U5 --> U6[U6 Settings]
    U5 --> U7[U7 Ideas]
    U5 --> U8[U8 Planner]
    U8 --> U9[U9 Excel import/export]
    U5 --> U10[U10 Kanban DnD]
    U5 --> U11[U11 Calendar]
    U5 --> U12[U12 Dashboard]
    U6 --> U13[U13 Docker/compose]
    U7 --> U14[U14 E2E + coverage gate]
    U8 --> U14
    U9 --> U14
    U10 --> U14
    U11 --> U14
    U12 --> U14
```

**Parallelization:** U1→U2/U3→U4→U5 is the critical path. Once U5 lands, **U6–U12 are independent vertical slices** (each: feature folder + module tests, consuming shared hooks) and can be taken by separate agents in worktrees, each merging to `main` as one small commit. U9 is the only intra-phase dependency (needs U8's Planner surface).

---

## Implementation Units

### Phase 0 — Foundation (sequential; critical path)

- U1. **Project scaffold & test tooling**

**Goal:** Stand up the Vite + React + TS (strict) app with Tailwind, shadcn init, the Supabase client, and the full test/coverage toolchain so every later unit has a place to write code and tests.

**Requirements:** R10, R11.

**Dependencies:** None.

**Files:**
- Create: `index.html`, `vite.config.ts`, `tsconfig.json` (strict), `tailwind.config.ts`, `postcss.config.js`, `components.json`, `src/main.tsx`, `src/App.tsx` (placeholder), `src/lib/supabase.ts`, `src/index.css`, `vitest.config.ts`, `playwright.config.ts`, `src/test/setup.ts`, `.env.example`
- Modify: `package.json` (deps + scripts: `dev`, `build`, `test`, `test:coverage`, `e2e`, `lint`), `.gitignore` (add `test-results/`, `playwright-report/`, `coverage/`)
- Test: `src/lib/supabase.test.ts`

**Approach:**
- Vite React-TS template; React Query provider, Zustand, dnd-kit, `xlsx`, `lucide-react`, `tailwindcss-animate` as deps. Tailwind theme extends brand tokens (`#0B4A7B` etc. — full palette in U3).
- `src/lib/supabase.ts` reads `import.meta.env.VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`, typed `createClient<Database>` (Database type generated in U2; use a stub type until then).
- `vitest.config.ts`: jsdom env, v8 coverage, thresholds `lines: 85, statements: 85, functions: 80, branches: 75`, exclude config/test/`*.d.ts`.
- `.env.example` documents the two VITE keys (no secrets).

**Patterns to follow:** Standard Vite-TS + shadcn-for-Vite setup; brand palette from `docs/prototype.html` `BRAND` object (~33–45).

**Test scenarios:**
- Happy path: `supabase.ts` exports a client when env vars are set (mock `import.meta.env`).
- Error path: throws a clear error when `VITE_SUPABASE_URL` is missing.
- Verification that `npm run test:coverage` runs and the threshold config is wired (a trivial passing test).

**Verification:** `npm run dev` serves a blank app; `npm run test:coverage` runs green; coverage thresholds present in config.

---

- U2. **Supabase schema, RLS, trigger, seed, types + `docs/supabase.md`**

**Goal:** Define the full multi-tenant schema with cascade rules, RLS policies, the signup trigger, Realtime publication, seed data, generated TS types, and a step-by-step setup guide for the already-provisioned project.

**Requirements:** R2, R3, R4, R8, R13.

**Dependencies:** U1.

**Files:**
- Create: `supabase/config.toml`, `supabase/migrations/0001_init_schema.sql`, `supabase/migrations/0002_rls_policies.sql`, `supabase/migrations/0003_signup_trigger.sql`, `supabase/migrations/0004_realtime.sql`, `supabase/seed.sql`, `src/lib/database.types.ts` (generated), `docs/supabase.md` (created in this planning step; migrations make it executable)
- Test: `supabase/tests/rls.test.ts` (integration, run against local Supabase)

**Approach:**
- 7 tables per ERD: `workspaces`, `workspace_members`, `platforms`, `ideas`, `planner_posts`, `follower_targets`, `followers_tracking`. UUID PKs (`gen_random_uuid()`), `timestamptz default now()`. FKs cascade per the cascade rules (platform delete cascades ideas/posts/targets/tracking).
- `is_workspace_member(ws_id uuid) returns boolean` SECURITY DEFINER, `search_path = ''`, body matches specs.md. RLS enabled on all tables; SELECT/INSERT/UPDATE/DELETE gated by `is_workspace_member(workspace_id)`. `workspaces` SELECT gated by `is_workspace_member(id)`; `workspace_members` SELECT by `user_id = auth.uid() OR is_workspace_member(workspace_id)`.
- `handle_new_user()` trigger on `auth.users` insert → insert `workspaces` row (name `"My Workspace"`) + `workspace_members` row (role `member`).
- `0004_realtime.sql` adds the 5 data tables to the `supabase_realtime` publication.
- Type generation via `supabase gen types typescript` into `src/lib/database.types.ts`.

**Execution note:** Start with a failing RLS integration test (insert as user A, assert user B cannot SELECT) to lock the security contract before policies are tuned.

**Technical design:** Full DDL/policies/trigger live in `docs/supabase.md`; migrations are the executable copy.

**Patterns to follow:** `docs/specs.md` §3–5 (schema + `is_workspace_member`).

**Test scenarios:**
- Covers AE1. Integration: inserting a new `auth.users` row creates exactly one `workspaces` + one `workspace_members` row.
- Covers AE2. Integration: user B cannot SELECT/UPDATE/DELETE user A's `planner_posts`/`ideas`/`platforms` (RLS denial).
- Covers AE4. Integration: deleting a `platforms` row cascades its `ideas`, `planner_posts`, `follower_targets`, `followers_tracking`.
- Edge case: unique constraints reject duplicate `(workspace_id, name)` platform and duplicate `(workspace_id, platform_id, year, month)` tracking rows.
- Happy path: a workspace member can CRUD their own rows.

**Verification:** `supabase db reset` applies all migrations + seed cleanly; RLS integration tests pass; `database.types.ts` compiles against the client.

---

- U3. **Design system, brand primitives & AppShell**

**Goal:** Ship the brand token layer, shadcn-wrapped primitives, shared helpers/constants, and the responsive shell (collapsible desktop sidebar + mobile bottom-tab bar) so feature modules drop into a finished frame.

**Requirements:** R10.

**Dependencies:** U1.

**Files:**
- Create: `src/lib/constants.ts`, `src/lib/format.ts`, `src/lib/platform-style.ts`, `src/components/ui/dialog.tsx`, `src/components/ui/select.tsx`, `src/components/ui/dropdown.tsx`, `src/components/ui/toast.tsx`, `src/components/ui/checkbox.tsx`, `src/components/ConfirmDialog.tsx`, `src/components/Toast.tsx`, `src/components/AppShell.tsx`
- Test: `src/lib/format.test.ts`, `src/lib/platform-style.test.ts`, `src/components/ConfirmDialog.test.tsx`, `src/components/AppShell.test.tsx`

**Approach:**
- Port `formatNum`, `abbreviateNum` (prototype ~67–80), `getPlatformStyle` (~104–112), constants (~47–52) verbatim, typed.
- Wrap shadcn Dialog/Select/Dropdown/Toast/Checkbox restyled to brand tokens; `ConfirmDialog`/`Toast` reproduce the prototype's rounded modal + top pill toast.
- `AppShell`: nav items (Dashboard/Board/Planner/Calendar/Ideas/Settings), active-tab state lifted to router or context, mobile bottom bar, desktop collapsible sidebar.

**Patterns to follow:** prototype `App`/`ConfirmDialog`/`Toast` (~115–318).

**Test scenarios:**
- Happy path: `formatNum(1500)→"1.5K"`, `formatNum(2_000_000)→"2.0M"`, `formatNum(0)→"0"`; `abbreviateNum` K/M/B thresholds.
- Edge case: `getPlatformStyle` maps facebook/instagram/x/youtube/linkedin/unknown to expected colors + icon; case-insensitive.
- Happy path: `ConfirmDialog` renders title/message, fires `onConfirm`/`onCancel`.
- Happy path: `AppShell` renders all six nav items; clicking a nav item changes active tab; bottom bar present at mobile widths.

**Verification:** Shell renders at desktop + mobile; primitives match brand; helper tests green.

---

- U4. **Auth & workspace resolution**

**Goal:** Email/password login + signup, session context, route guard, and resolution of the user's active workspace.

**Requirements:** R4, R5.

**Dependencies:** U2, U3.

**Files:**
- Create: `src/features/auth/AuthProvider.tsx`, `src/features/auth/useAuth.ts`, `src/features/auth/LoginPage.tsx`, `src/features/auth/SignupPage.tsx`, `src/features/auth/RequireAuth.tsx`, `src/features/auth/useWorkspace.ts`
- Modify: `src/App.tsx` (route gating)
- Test: `src/features/auth/AuthProvider.test.tsx`, `src/features/auth/LoginPage.test.tsx`, `src/features/auth/useWorkspace.test.ts`, `src/features/auth/auth.integration.test.ts`

**Approach:**
- `AuthProvider` subscribes to `supabase.auth.onAuthStateChange`, exposes `session`/`user`/`signIn`/`signUp`/`signOut`.
- `useWorkspace` queries `workspace_members` for the current user, returns the (single) active `workspace_id`; stored in context for all data hooks.
- `RequireAuth` redirects unauthenticated users to `LoginPage`.

**Execution note:** Implement the workspace-resolution contract test-first (signup → exactly one workspace resolved).

**Test scenarios:**
- Covers AE1. Integration: signup resolves exactly one workspace for the new user.
- Happy path: `LoginPage` submits credentials and calls `signIn`; error message shows on failure.
- Happy path: `SignupPage` validates email/password and calls `signUp`.
- Edge case: `RequireAuth` renders children when session present, redirects when absent.
- Error path: invalid credentials surface a brand error toast, no crash.

**Verification:** A user can sign up, lands authenticated with a resolved workspace; logout returns to login.

---

- U5. **Data & state layer (React Query hooks + Realtime + Zustand filters)** — heavy logic

**Goal:** The shared, typed data-access layer every feature module consumes: per-entity query/mutation hooks, workspace-scoped Realtime subscriptions, and the Zustand UI-filter store. Authors a co-located `AGENTS.md`.

**Requirements:** R2, R8, R9 (debounce primitive lives here).

**Dependencies:** U2, U4.

**Files:**
- Create: `src/features/data/queries/platforms.ts`, `.../ideas.ts`, `.../plannerPosts.ts`, `.../followers.ts`, `src/features/data/hooks/usePlatforms.ts`, `.../useIdeas.ts`, `.../usePlannerPosts.ts`, `.../useFollowers.ts`, `src/features/data/useRealtimeSync.ts`, `src/features/data/useDebouncedMutation.ts`, `src/stores/filterStore.ts`, `src/features/data/AGENTS.md`
- Test: `.../plannerPosts.test.ts`, `.../useDebouncedMutation.test.ts`, `src/stores/filterStore.test.ts`, `src/features/data/data.integration.test.ts`

**Approach:**
- Each entity: typed CRUD functions (always filter by `workspace_id`) + React Query hooks with stable cache keys `[entity, workspaceId, …filters]`.
- `usePlannerPosts` write path derives `post_month` from `post_date`; resolves `Multiple`→first platform on insert where required.
- `useRealtimeSync` subscribes to Postgres changes on the 5 tables for the active workspace and invalidates/patches matching caches.
- `useDebouncedMutation(1000)`: local optimistic state immediately, persist after 1s idle, reconcile with server/realtime.
- `filterStore`: year/month/platform/active-metrics, shared by modules.
- `AGENTS.md`: documents hook → table → cache-key map and the debounce/realtime contract (per R13).

**Execution note:** Debounce + realtime reconciliation is the fragile seam — write the debounce hook test-first.

**Test scenarios:**
- Covers AE6. Happy path: `useDebouncedMutation` fires one persist 1000ms after the last change, not per keystroke (fake timers).
- Edge case: rapid edits within 1s collapse to a single write with the latest value.
- Happy path: `post_month` derived correctly from `post_date` (e.g. `2026-03-14`→`March`).
- Edge case: `Multiple` platform on planner insert resolves to first workspace platform.
- Integration: a write through a hook round-trips to Supabase and a simulated realtime event updates the cache.
- Happy path: `filterStore` toggling metrics keeps ≥1 active metric (prototype invariant).

**Verification:** Modules can read/write all entities via hooks; a second session sees realtime updates; debounce persists once.

---

### Phase 1 — Feature modules (parallelizable after U5)

- U6. **Settings module (platforms + followers tracker)**

**Goal:** Manage platforms (add; delete with severe cascade warning) and edit yearly targets + monthly actuals per platform/year.

**Requirements:** R1, R2 (cascade UX via R3/AE4).

**Dependencies:** U5.

**Files:**
- Create: `src/features/settings/SettingsPage.tsx`, `.../PlatformList.tsx`, `.../FollowersTrackerTable.tsx`
- Test: `src/features/settings/SettingsPage.test.tsx`, `.../FollowersTrackerTable.test.tsx`

**Approach:** Port prototype `Setup` (~1739–1891). Platform delete opens `ConfirmDialog` with the cascade warning before calling delete. Followers table edits `follower_targets` (yearly) + `followers_tracking` (monthly), year selector.

**Test scenarios:**
- Happy path: add platform inserts and renders it; duplicate name rejected.
- Covers AE4. Happy path: deleting a platform shows the cascade-warning modal; confirming calls delete.
- Happy path: editing a monthly actual / yearly target persists the right cell (platform+month / platform+year).
- Edge case: empty platform name is ignored.

**Verification:** Platforms CRUD works; cascade warning shown; follower edits persist and reflect in Dashboard math.

---

- U7. **Ideas Bank module**

**Goal:** CRUD ideas (idea text, platform, reference link, notes) with optional "Push to Planner" on create.

**Requirements:** R1, F4.

**Dependencies:** U5.

**Files:**
- Create: `src/features/ideas/IdeasPage.tsx`, `.../IdeaModal.tsx`
- Test: `src/features/ideas/IdeasPage.test.tsx`, `.../IdeaModal.test.tsx`

**Approach:** Port prototype `IdeasBank` (~1582–1737). `platform = Multiple` → `platform_id = null`. "Push to Content Planner" checkbox also inserts a `planner_posts` row (date + goal).

**Test scenarios:**
- Happy path: create idea inserts a row; edit updates; delete shows confirm then removes.
- Happy path: "Push to Planner" checked also creates a planner post with chosen date/goal.
- Edge case: `Multiple` platform persists as null `platform_id` and renders as "Multiple".
- Edge case: empty idea text is ignored.

**Verification:** Ideas CRUD works; push-to-planner creates a matching post.

---

- U8. **Planner module (debounced inline table)** — heavy logic

**Goal:** Spreadsheet-style planner with year/month filter, inline-editable cells (1s debounce), computed Total Eng + Rate, add/delete rows. Authors a co-located `AGENTS.md`.

**Requirements:** R1, R9, R13.

**Dependencies:** U5.

**Files:**
- Create: `src/features/planner/PlannerPage.tsx`, `.../PlannerRow.tsx`, `.../usePlannerRow.ts`, `src/features/planner/AGENTS.md`
- Test: `src/features/planner/PlannerPage.test.tsx`, `.../usePlannerRow.test.ts`

**Approach:** Port prototype `Planner` (~1147–1425) minus Excel (U9). Each editable cell updates local state instantly and schedules a debounced persist via `useDebouncedMutation`. Computed columns: `engagement = likes+repost+comment+saved`, `rate = engagement/views`. Delete via `ConfirmDialog`. `AGENTS.md` documents the cell→field→debounce flow.

**Test scenarios:**
- Covers AE6. Happy path: editing a metric cell updates the UI instantly and persists once after 1s.
- Happy path: Total Eng + Rate recompute from edited metrics; rate is `0%` when views=0.
- Happy path: year/month filter narrows rows; add row inserts with sane defaults; delete confirms then removes.
- Edge case: changing the date updates the derived month and re-files the row under the new month filter.

**Verification:** Inline edits persist once after 1s; computed columns correct; filter/add/delete work.

---

- U9. **Excel template / import / export** — heavy logic

**Goal:** XLSX template download, import (with the column-shift auto-fix), and export, wired into the Planner toolbar via the `xlsx` npm package.

**Requirements:** R6, R13 (co-located notes in Planner `AGENTS.md`).

**Dependencies:** U8.

**Files:**
- Create: `src/features/planner/excel/exportPlanner.ts`, `.../importPlanner.ts`, `.../template.ts`
- Modify: `src/features/planner/PlannerPage.tsx` (toolbar buttons)
- Test: `src/features/planner/excel/importPlanner.test.ts`, `.../exportPlanner.test.ts`

**Approach:** Port prototype `downloadTemplate`/`handleFileUpload`/`exportToExcel` (~1163–1267) to `xlsx`. Preserve Excel-serial-date conversion and the column-shift auto-fix heuristic. Import maps platform by name to the workspace's platforms (unknown → skip, toast count — see deferred Q).

**Test scenarios:**
- Happy path: export produces a sheet with the expected columns + computed Engagement/Rate.
- Happy path: import parses rows into planner inserts; Excel serial dates convert correctly.
- Edge case: column-shifted CSV (platform leaked into Content Theme) is auto-corrected to the right fields.
- Error path: empty/garbage file surfaces a toast and inserts nothing.
- Edge case: unknown platform name is skipped and counted.

**Verification:** Round-trip export→import preserves data; auto-fix handles the shifted-column case.

---

- U10. **Kanban board (dnd-kit, promotion/demotion)** — heavy logic

**Goal:** Drag cards across status columns; drag Idea→column (promote) and Planner→Idea (demote), with year/month filter and add/edit modal. Authors a co-located `AGENTS.md`.

**Requirements:** R1, R7, F4, R13.

**Dependencies:** U5.

**Files:**
- Create: `src/features/kanban/KanbanPage.tsx`, `.../KanbanColumn.tsx`, `.../KanbanCard.tsx`, `.../useKanbanDrop.ts`, `src/features/kanban/AGENTS.md`
- Test: `src/features/kanban/useKanbanDrop.test.ts`, `.../KanbanPage.test.tsx`

**Approach:** Port prototype `KanbanBoard` (~880–1145) onto dnd-kit. Columns: `Idea`(=ideas table) + 4 statuses. Promotion = delete idea + insert planner post (resolve `Multiple`→first platform); demotion = delete post + insert idea; same-board move = update `status`. `AGENTS.md` documents the drop-transition matrix.

**Test scenarios:**
- Covers AE5. Happy path: dropping an Idea on a status column inserts a planner post with that status and removes the idea.
- Happy path: dropping a planner card on another status updates `status` only.
- Happy path: dropping a planner card on the Idea column demotes it (insert idea, delete post).
- Edge case: dropping on the same column is a no-op.
- Edge case: `Multiple` idea promotion resolves platform to the first workspace platform.

**Verification:** All drag transitions persist correctly; board respects year/month filter.

---

- U11. **Calendar module**

**Goal:** Month grid(s) (Full Year / YTD / single month) showing posts as platform chips; click a day to add a post.

**Requirements:** R1.

**Dependencies:** U5.

**Files:**
- Create: `src/features/calendar/CalendarPage.tsx`, `.../MonthGrid.tsx`, `.../AddContentModal.tsx`
- Test: `src/features/calendar/MonthGrid.test.tsx`, `.../CalendarPage.test.tsx`

**Approach:** Port prototype `Calendar` (~1427–1580). Day-cell padding from first weekday; posts filtered by exact date; add modal inserts a planner post.

**Test scenarios:**
- Happy path: a month renders correct day count + leading padding; days with posts show chips.
- Happy path: clicking a day's add opens the modal pre-filled with that date; save inserts a post.
- Edge case: Full Year renders 12 grids; YTD renders months up to current.
- Edge case: a day with multiple posts lists them all.

**Verification:** Calendar reflects planner data; adding from a day persists and appears.

---

- U12. **Dashboard module (metrics + charts)** — heavy logic

**Goal:** Read-only analytics: filters (period/year/platform slicer), KPI cards with MoM growth badges, engagement trend line chart, posts-per-channel donut, engagement-rate-by-channel bars. Authors a co-located `AGENTS.md`.

**Requirements:** R1, R13.

**Dependencies:** U5.

**Files:**
- Create: `src/features/dashboard/DashboardPage.tsx`, `.../metrics.ts`, `.../PlatformSlicer.tsx`, `.../KpiCards.tsx`, `.../TrendChart.tsx`, `.../ChannelCharts.tsx`, `src/features/dashboard/AGENTS.md`
- Test: `src/features/dashboard/metrics.test.ts`, `.../DashboardPage.test.tsx`

**Approach:** Port prototype `Dashboard` (~322–877). Extract pure functions into `metrics.ts`: `calcMetrics`, growth, `chartData`, `platformEngRates`. Only `Publish` posts count. Charts stay hand-rolled SVG (prototype). `AGENTS.md` documents the metric formulas + aggregate-vs-month rules.

**Test scenarios:**
- Covers AE3. Happy path: only `Publish` posts contribute to metrics; non-publish excluded.
- Happy path: `engagement`/`engRate`/follower aggregation match prototype formulas for a known fixture.
- Edge case: growth badges hidden in Full Year/YTD aggregate views; shown month-over-month otherwise.
- Edge case: views=0 → engRate 0; previous month=0 → growth 100% when current>0.
- Happy path: platform slicer filters all visualizations; post counts per platform correct.

**Verification:** Numbers match the prototype on identical data; slicer/period filters drive all charts.

---

### Phase 2 — Finalization

- U13. **Docker, compose & local dev workflow**

**Goal:** Containerize the app and provide a one-command local dev/integration environment with Supabase.

**Requirements:** R12.

**Dependencies:** U6 (any one module proving the app boots end-to-end; practically after Phase 1 begins landing).

**Files:**
- Create: `Dockerfile`, `docker-compose.yml`, `nginx.conf`, `.dockerignore`
- Modify: `docs/supabase.md` (local CLI + compose section), `README.md` (run instructions)
- Test: none (infra) — `Test expectation: none -- container/build config; validated by the E2E job in U14 running against compose.`

**Approach:** Multi-stage Dockerfile (node build → nginx serving `dist/` with SPA fallback). `docker-compose.yml` wires the app service + Supabase local stack for dev/integration; env passed via `.env`. Document `supabase start`, migrations, type-gen.

**Verification:** `docker compose up` serves the built app; local Supabase reachable; documented commands work.

---

- U14. **E2E suite & coverage gate**

**Goal:** Playwright happy-path coverage and enforcement of the ≥85% unit/integration coverage gate in CI.

**Requirements:** R11.

**Dependencies:** U7, U8, U9, U10, U11, U12.

**Files:**
- Create: `e2e/auth.spec.ts`, `e2e/planner-dashboard.spec.ts`, `e2e/kanban.spec.ts`, `e2e/excel-import.spec.ts`, `.github/workflows/ci.yml`
- Modify: `vitest.config.ts` (confirm thresholds), `README.md`
- Test: the specs above are the tests.

**Approach:** Playwright against the app + local Supabase (compose from U13). CI: install → `test:coverage` (gate fails build <85%) → build → e2e.

**Test scenarios:**
- Covers F1/AE1. E2E: signup → land authenticated with a workspace.
- Covers AE3. E2E: add platform → create a `Publish` planner post → see it counted on Dashboard.
- Covers AE5. E2E: drag an Idea to a Kanban column → it becomes a planner post.
- Covers AE6. E2E: edit a Planner cell → reload → value persisted.
- E2E: import an XLSX → rows appear in Planner.

**Verification:** E2E suite green against compose; CI fails when coverage <85%.

---

## System-Wide Impact

- **Interaction graph:** Realtime subscriptions (U5) touch every module; the signup trigger (U2) is the entry point for all workspace-scoped data; `filterStore` (U5) drives Dashboard/Kanban/Planner/Calendar.
- **Error propagation:** Supabase errors surface as brand toasts (U3 `Toast`); mutations roll back optimistic state on failure (U5).
- **State lifecycle risks:** Debounced writes vs incoming realtime events can race (U5) — last-write-wins, reconciled in `useDebouncedMutation`/`useRealtimeSync`. Idea↔Planner promotion is a two-step delete+insert (U7/U10) — must not leave orphans if the second step fails (wrap or compensate).
- **API surface parity:** All entity hooks must filter by `workspace_id` — a single missing filter is an RLS-masked data leak in the UI; covered by U2 RLS tests + U5 integration tests.
- **Integration coverage:** RLS denial (U2), signup trigger (U2/U4), debounce round-trip (U5), promotion/demotion (U10) — all need integration tests, not just mocks.
- **Unchanged invariants:** Existing `.env` keys and `.gitignore` are preserved; the live Supabase project URL/key are reused, not rotated.

---

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| Missing `workspace_id` filter in a hook leaks/misattributes data | RLS is the backstop (U2); U5 integration tests assert scoping; AGENTS.md documents the rule |
| Debounce ↔ Realtime race causes flicker or lost edits | Last-write-wins + reconciliation in U5; debounce hook tested with fake timers |
| Idea↔Planner two-step promotion orphans a row on partial failure | Compensate/rollback in `useKanbanDrop`; integration test the failure path |
| `Multiple` platform has no FK target | Nullable `ideas.platform_id`; promotion resolves to first platform (decided) |
| Coverage gate (85%) hard to hit on chart-heavy UI | Extract pure logic (`metrics.ts`, `excel/*`, `useDebouncedMutation`) for dense unit tests; charts get render smoke tests |
| Parallel agents on `main` collide | Foundation (U1–U5) lands serially; Phase 1 modules in worktrees, merged as small commits; U9 waits on U8 |
| Email confirmation on blocks hackathon signup | Disabled in Supabase Auth settings, documented in `supabase.md` |

---

## Documentation / Operational Notes

- `docs/supabase.md` (created in this step) is the manual setup runbook — must be followed before U4+ work against the cloud project.
- Root `AGENTS.md` (created in this step) is the knowledge map; heavy-logic units (U5, U8, U10, U12) add co-located `AGENTS.md` files as they land.
- README run instructions delivered in U13/U14.

---

## Sources & References

- **Origin document:** [docs/brainstorms/2026-06-12-socmed-tracker-production-requirements.md](docs/brainstorms/2026-06-12-socmed-tracker-production-requirements.md)
- Behavioral source: `docs/prototype.html`
- Architecture source: `docs/specs.md`
- Setup runbook: `docs/supabase.md`
