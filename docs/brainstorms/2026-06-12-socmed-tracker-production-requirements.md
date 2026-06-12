# Requirements: Nicslab Social Media Tracker — Production Migration

**Date:** 2026-06-12
**Status:** Ready for planning
**Scope tier:** Deep — feature (product shape inherited from prototype + specs)
**Sources:** `docs/prototype.html` (behavioral source of truth), `docs/specs.md` (production architecture)

---

## 1. Problem & Goal

The Nicslab Social Media Tracker exists today as a single-file React prototype that persists everything to browser `localStorage`. It lets a marketing team plan, track, and analyze social content across platforms (Dashboard, Kanban board, Planner table, Calendar, Idea Bank, Settings).

**Goal:** Migrate it to a production-ready full-stack application backed by Supabase — real auth, a multi-tenant Postgres data model, and Row Level Security — without losing the prototype's polished iOS-style UX. Ship with ≥80% test coverage and a Docker/compose setup for reproducible dev and deploy.

**Why now:** localStorage means no real accounts, no shared data, no durability, and no path to team collaboration. The schema and RLS design already exist in `specs.md`; this build makes them real.

## 2. Users & Value

- **Primary user:** A member of a marketing team (e.g. "Nicslab Marketing Team") planning and reviewing social content.
- **Value:** Plans and metrics survive across devices and browsers, are scoped to a shared workspace, and stay private to that workspace via RLS — while the day-to-day UX matches the prototype they already like.

## 3. Decisions (resolved this session)

| Area | Decision |
|---|---|
| **UI strategy** | Reproduce the prototype's exact look (custom Tailwind, `#0B4A7B` brand, rounded cards, iOS aesthetic). Use **shadcn/ui only for behavior-heavy primitives** (Dialog, Select, Dropdown, Toast, Checkbox), restyled to brand. Not a stock-shadcn rebuild. |
| **Auth** | Supabase Auth, **email + password only**. No OAuth, no magic link. |
| **Collaboration** | **Single auto-created workspace per signup.** Build the full `workspace_id` + `workspace_members` + RLS architecture so multi-user is possible later, but **no invite flow, no member management UI, no workspace switcher** in this build. |
| **Source of truth** | **Prototype behavior wins.** Adopt specs' production architecture (workspace_id, RLS, cascade delete); adapt schema field-by-field to what the prototype UI actually needs. |
| **Excel import/export** | In scope. Replace CDN SheetJS with the `xlsx` npm package. Preserve template download, import (incl. the column-shift auto-fix), and export. |
| **Kanban drag & drop** | In scope, via **dnd-kit** (accessible). Includes Idea→Planner promotion and Planner→Idea demotion. |
| **Realtime** | In scope. Supabase Realtime so workspace edits propagate live across sessions. |
| **Debounced Planner saving** | In scope, **1000ms** debounce. Local state updates instantly; persist after 1s idle. |
| **Server/UI state** | React Query (server state + cache + realtime invalidation) + Zustand (UI filters: year/month/platform/active metrics) + React Context (auth/session). |
| **Testing** | Vitest + React Testing Library (unit + integration, **≥80% lines/statements**); Playwright for a few E2E happy paths. Integration tests run against **local Supabase** (Docker). |
| **Docker** | Multi-stage Dockerfile (Vite build → nginx static serve) + `docker-compose.yml` wiring the app and a local Supabase stack for dev. |

## 4. Modules & Behavior (the six tabs)

All modules operate on the **active workspace** and read/write Supabase (no localStorage). Each retains the prototype's exact layout, brand styling, mobile bottom-tab bar, and desktop collapsible sidebar.

1. **Dashboard** — Read-only analytics. Filters: period (Full Year / YTD / specific month), year, platform slicer. KPI cards (Total Engagement, Follower Growth, Impressions, Engagement Rate) with month-over-month growth badges (hidden in aggregate views). Engagement trend line chart with toggleable metric series. "Posts per Channel" donut + "Engagement Rate by Channel" bars. Only `Publish`-status posts count toward metrics. `engagement = likes + repost + comment + saved`; `engRate = engagement / views × 100`.
2. **Board (Kanban)** — Columns: `Idea, Planned, In Progress, On Hold, Publish`. `Idea` column is backed by the `ideas` table; the rest are `planner_posts` grouped by `status`. Year/month filter. Drag a card to a new status column (update), drag Idea→column (promote: delete idea + insert planner post), drag Planner→Idea (demote). Add/edit/delete via modal. Mobile FAB.
3. **Planner (table)** — Spreadsheet-style. Year/month filter. Inline-editable cells (date, platform, theme, references, caption, goal, status, and 5 metric columns) with **1s debounced** persistence. Computed Total Eng + Rate columns. Add row, delete row (with confirm dialog). Excel template / import / export.
4. **Calendar** — Month grid(s) (Full Year / YTD / single month). Days show posts as platform-colored chips. Click a day's `+` to add a post via modal. Mobile FAB.
5. **Ideas (Idea Bank)** — Table of ideas (idea text, platform, reference link, notes). Add/edit/delete with confirm. "Push to Content Planner" checkbox on create → also inserts a `planner_posts` row with chosen date + goal.
6. **Settings (Setup)** — Manage platforms (add; delete with **severe cascade warning** modal). Followers tracker table: per-platform **yearly target** + **monthly actuals** for the selected year. Replaces the prototype's "Local Storage Active" card with workspace/account info.

## 5. Data Model (adapted from specs; prototype-faithful)

Architecture per `specs.md`: all core tables key on `workspace_id`, not `user_id`. Cascade delete on `platform_id`.

- **workspaces** `(id, name, created_at)`
- **workspace_members** `(workspace_id, user_id, role default 'member', created_at)` — PK `(workspace_id, user_id)`
- **platforms** `(id, workspace_id, name, created_at)` — unique `(workspace_id, name)`
- **ideas** `(id, workspace_id, theme, platform_id, reference_url, notes, created_at)`
- **planner_posts** `(id, workspace_id, post_date, post_month, platform_id, theme, reference_url, notes, goal, status, metric_views, metric_likes, metric_comments, metric_reposts, metric_saved, created_at)`
- **Followers (adapted — split to match prototype):**
  - `follower_targets (id, workspace_id, platform_id, year, target)` — unique `(workspace_id, platform_id, year)` — *yearly* target
  - `followers_tracking (id, workspace_id, platform_id, year, month, actual_followers)` — unique `(workspace_id, platform_id, year, month)` — *monthly* actuals

  > Divergence note: specs put `target_followers` on the monthly row; the prototype dashboard uses a single yearly target + monthly actuals. We follow the prototype.

**Enum-like value sets (from prototype):**
- Statuses: `Planned, In Progress, On Hold, Publish` (+ `Idea` lives in the `ideas` table, not as a post status).
- Goals: `Branding, Awareness, Conversion, Engagement, Educational, Other`.

**Signup trigger:** On new user, a DB trigger/edge function creates a `workspaces` row and the matching `workspace_members` row.

**RLS:** `is_workspace_member(ws_id)` SECURITY DEFINER helper; SELECT/INSERT/UPDATE/DELETE on all data tables gated by `is_workspace_member(workspace_id)`.

## 6. Cross-cutting Requirements

- **Auth gate:** Unauthenticated users see Login/Signup; authenticated users load the app against their resolved workspace_id. All queries carry the active workspace_id.
- **Realtime:** Subscribe to workspace-scoped changes on `planner_posts`, `ideas`, `platforms`, followers tables; invalidate/patch React Query caches on change.
- **Strict TypeScript:** Typed Supabase responses and UI state (generate types from the Supabase schema).
- **Optimistic + debounced writes:** Planner inline edits update local state immediately, persist after 1s idle; reconcile against server/realtime.
- **Cascade UX:** Platform deletion shows the "this will delete ALL ideas and planner posts for this platform" warning before the `DELETE`.

## 7. Testing & Coverage (≥80%)

- **Unit (Vitest + RTL):** formatters (`abbreviateNum`, `formatNum`), metric/engagement/growth calculations, date→month derivation, Excel column-shift auto-fix, Zustand filter logic, debounce hook.
- **Component (RTL):** each module renders, modals open/save/delete, filters change output, slicer filtering, confirm dialogs.
- **Integration (against local Supabase):** auth signup→workspace creation trigger, RLS enforcement (cross-workspace denial), CRUD per table, Idea↔Planner promotion/demotion, cascade delete, debounced save round-trip.
- **E2E (Playwright):** signup→add platform→create planner post→see it on Dashboard; Kanban drag promotion; Excel import.
- **Coverage gate:** ≥80% lines/statements enforced in CI config.

## 8. Docker

- **Dockerfile:** multi-stage — `node` build of the Vite app → `nginx` serving static output with SPA fallback.
- **docker-compose.yml:** the app service + local Supabase stack (Postgres/Auth/Realtime) for dev and integration tests; env wiring for Supabase URL/anon key.
- Document the local Supabase CLI workflow (migrations, seed, type generation).

## 9. Scope Boundaries

**In scope:** 6 modules at prototype parity, email/password auth, single-workspace multi-tenant schema + RLS, Excel import/export, Kanban DnD, Realtime, debounced Planner, ≥80% tests, Docker/compose.

**Deferred (architecture supports, not built now):** workspace invites, member management UI, workspace switcher, roles beyond `member`.

**Outside this build:** OAuth / magic-link auth, real social-platform API integrations or auto-publishing, notifications/reminders, analytics beyond the prototype's charts, billing.

## 10. Open Assumptions (validate in planning)

- Followers model split into yearly target + monthly actuals (vs specs' per-month target) — confirmed by prototype, flagged here.
- `post_month` stored denormalized (derived from `post_date`) to match prototype filter logic; kept in sync on write.
- Excel import maps to the active workspace's existing platforms by name; unknown platform names handled gracefully (create or reject — decide in planning).
- Realtime is workspace-scoped; conflict resolution is last-write-wins (acceptable for MVP).

## 11. Success Criteria

- A user can sign up, gets an auto-created workspace, and all six modules work end-to-end against Supabase with data persisting across sessions/devices.
- RLS provably prevents access to another workspace's rows.
- Prototype look-and-feel preserved (brand, layout, mobile/desktop nav).
- `vitest run --coverage` reports ≥80% lines/statements and passes in CI.
- `docker compose up` brings up the app + local Supabase for dev.
