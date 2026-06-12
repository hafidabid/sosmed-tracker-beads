# Supabase Setup Guide — Nicslab Social Media Tracker

This is the manual runbook for configuring the Supabase project that backs the app. Follow it **before** running any auth/data feature work. It covers: project settings, the full SQL (schema → RLS → trigger → realtime → seed), auth configuration, environment variables, type generation, local development, and a verification checklist.

The executable copy of this SQL lives in `supabase/migrations/`. This doc is the human-facing explanation of what each piece does and what you must click in the dashboard.

---

## 0. Prerequisites

- A Supabase project (already provisioned — its URL + publishable key are in `.env`).
- [Supabase CLI](https://supabase.com/docs/guides/cli) installed (`brew install supabase/tap/supabase`) for migrations, local dev, and type generation.
- Docker Desktop running (the local Supabase stack and the app's compose file both need it).

---

## 1. Environment Variables

The app uses Vite's **new** Supabase API key naming (publishable key, not the legacy `anon` key). `.env` already contains:

```bash
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

- `.env` is gitignored. Keep `.env.example` (keys only, no values) in version control.
- The **publishable key** is safe to ship to the browser — RLS is what protects data. Never put the **secret key** (`sb_secret_...`) in any `VITE_*` var or client code.
- Find both under **Dashboard → Project Settings → API keys**.

---

## 2. Database Schema

All core tables key on `workspace_id` (not `user_id`) so a workspace's data can later be shared by multiple members. Cascade delete flows from `platforms`: deleting a platform removes its ideas, planner posts, and follower rows.

> **Design note (prototype-faithful):** `ideas.platform_id` is **nullable** — `NULL` represents the prototype's "Multiple" platform. `planner_posts.platform_id` is **NOT NULL**; promoting a "Multiple" idea resolves to the workspace's first platform. Followers are split into a yearly **target** table and a monthly **actuals** table to match the prototype's Settings tracker and Dashboard math.

`supabase/migrations/0001_init_schema.sql`:

```sql
-- Extensions (gen_random_uuid)
create extension if not exists pgcrypto;

-- 1. workspaces
create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My Workspace',
  created_at timestamptz not null default now()
);

-- 2. workspace_members (join table; single-role MVP)
create table public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member',
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

-- 3. platforms (unique per workspace by name)
create table public.platforms (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (workspace_id, name)
);

-- 4. ideas (platform_id nullable = "Multiple")
create table public.ideas (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  platform_id uuid references public.platforms(id) on delete cascade,
  theme text not null,
  reference_url text,
  notes text,
  created_at timestamptz not null default now()
);

-- 5. planner_posts (the Kanban/Calendar/Table data)
create table public.planner_posts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  platform_id uuid not null references public.platforms(id) on delete cascade,
  post_date date not null,
  post_month text not null,                 -- derived from post_date on write
  theme text not null,
  reference_url text,
  notes text,
  goal text not null default 'Awareness',
  status text not null default 'Planned',    -- Planned | In Progress | On Hold | Publish
  metric_views integer not null default 0,
  metric_likes integer not null default 0,
  metric_comments integer not null default 0,
  metric_reposts integer not null default 0,
  metric_saved integer not null default 0,
  created_at timestamptz not null default now()
);

-- 6. follower_targets (yearly target per platform)
create table public.follower_targets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  platform_id uuid not null references public.platforms(id) on delete cascade,
  year integer not null,
  target integer not null default 0,
  unique (workspace_id, platform_id, year)
);

-- 7. followers_tracking (monthly actuals per platform)
create table public.followers_tracking (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  platform_id uuid not null references public.platforms(id) on delete cascade,
  year integer not null,
  month text not null,                       -- 'January' .. 'December'
  actual_followers integer not null default 0,
  unique (workspace_id, platform_id, year, month)
);

-- Helpful indexes for workspace-scoped reads
create index on public.platforms (workspace_id);
create index on public.ideas (workspace_id);
create index on public.planner_posts (workspace_id, post_month);
create index on public.follower_targets (workspace_id, year);
create index on public.followers_tracking (workspace_id, year);
```

---

## 3. Row Level Security (RLS)

RLS is the real security boundary. The helper function checks membership; every data policy reuses it.

`supabase/migrations/0002_rls_policies.sql`:

```sql
-- Membership helper. SECURITY DEFINER so it can read workspace_members
-- regardless of the caller's own RLS; empty search_path prevents hijacking.
create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  return exists (
    select 1 from public.workspace_members
    where workspace_id = ws_id and user_id = auth.uid()
  );
end;
$$;

-- Enable RLS everywhere
alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.platforms         enable row level security;
alter table public.ideas             enable row level security;
alter table public.planner_posts     enable row level security;
alter table public.follower_targets  enable row level security;
alter table public.followers_tracking enable row level security;

-- workspaces: a member can see/update their workspace
create policy "ws_select" on public.workspaces
  for select using (public.is_workspace_member(id));
create policy "ws_update" on public.workspaces
  for update using (public.is_workspace_member(id));

-- workspace_members: you can see rows for workspaces you belong to (or your own row)
create policy "wm_select" on public.workspace_members
  for select using (user_id = auth.uid() or public.is_workspace_member(workspace_id));

-- Data tables: full CRUD gated by membership of the row's workspace.
-- Repeat this block for: platforms, ideas, planner_posts, follower_targets, followers_tracking
create policy "platforms_all" on public.platforms
  for all using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "ideas_all" on public.ideas
  for all using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "planner_posts_all" on public.planner_posts
  for all using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "follower_targets_all" on public.follower_targets
  for all using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));

create policy "followers_tracking_all" on public.followers_tracking
  for all using (public.is_workspace_member(workspace_id))
  with check (public.is_workspace_member(workspace_id));
```

> **Why `with check` too:** `using` filters which rows are visible/affected; `with check` prevents inserting/updating a row into a workspace you don't belong to. Both are required to fully close the boundary.

---

## 4. Signup Trigger (auto-create workspace)

When a new user signs up, automatically create their workspace and membership so they land in a ready app.

`supabase/migrations/0003_signup_trigger.sql`:

```sql
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_ws_id uuid;
begin
  insert into public.workspaces (name)
  values ('My Workspace')
  returning id into new_ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_ws_id, new.id, 'member');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

---

## 5. Realtime

Enable Postgres-change broadcasts on the data tables so edits propagate live across sessions in the same workspace.

`supabase/migrations/0004_realtime.sql`:

```sql
alter publication supabase_realtime add table public.platforms;
alter publication supabase_realtime add table public.ideas;
alter publication supabase_realtime add table public.planner_posts;
alter publication supabase_realtime add table public.follower_targets;
alter publication supabase_realtime add table public.followers_tracking;
```

The client subscribes per workspace and filters changes by `workspace_id` (see `src/features/data/useRealtimeSync.ts`). RLS still applies to realtime — users only receive changes they're allowed to read.

---

## 6. Auth Configuration (Dashboard)

**Dashboard → Authentication → Providers / Sign In:**

- Enable **Email** provider.
- **Confirm email: OFF** for the hackathon (lets signups log in immediately). Re-enable later for production — it's a single toggle.
- Disable other providers (no OAuth/magic-link in this build).

**Dashboard → Authentication → URL Configuration:**

- Site URL: `http://localhost:5173` (Vite dev) for local; add your deploy URL when hosting.

---

## 7. Seed Data (optional, for local/dev)

`supabase/seed.sql` can pre-populate platforms for a test workspace. Because platforms are workspace-scoped and workspaces are created by the signup trigger, seed after creating a test user, or seed platforms referencing a known workspace id. Example shape:

```sql
-- after a test user + workspace exist, replace :ws with the workspace id
insert into public.platforms (workspace_id, name) values
  (:ws, 'Facebook'), (:ws, 'Instagram'), (:ws, 'X'),
  (:ws, 'YouTube'), (:ws, 'LinkedIn')
on conflict do nothing;
```

---

## 8. TypeScript Types (strict)

Generate types from the live schema so the client is fully typed:

```bash
supabase gen types typescript --project-id <your-project-ref> > src/lib/database.types.ts
# or, against the local stack:
supabase gen types typescript --local > src/lib/database.types.ts
```

Re-run whenever migrations change. The Supabase client is created as `createClient<Database>(...)` so every query is type-checked.

---

## 9. Local Development

```bash
supabase start                      # boots local Postgres/Auth/Realtime in Docker
supabase db reset                   # applies all migrations in supabase/migrations + seed.sql
supabase gen types typescript --local > src/lib/database.types.ts
npm run dev                         # Vite against local or cloud per .env
```

Integration tests (RLS, signup trigger, data round-trips) run against this local stack. The app's `docker-compose.yml` (see plan U13) wires the app service alongside it.

---

## 10. Verification Checklist

Run these to confirm the project is correctly configured:

- [ ] `supabase db reset` applies all 4 migrations + seed with no errors.
- [ ] Creating a user (Dashboard → Auth → Add user, or app signup) auto-creates exactly **one** workspace + one `workspace_members` row.
- [ ] As user A, insert a platform; as user B, `select * from platforms` returns **zero** of A's rows (RLS works).
- [ ] Deleting a platform removes its ideas, planner_posts, follower_targets, and followers_tracking (cascade).
- [ ] An edit in one browser tab appears in a second tab of the same workspace within ~1s (realtime).
- [ ] `src/lib/database.types.ts` compiles and the client is typed.
- [ ] Email login works without an email-confirmation step.

---

## Quick Reference

| Concern | Where |
|---|---|
| API keys | Dashboard → Project Settings → API keys (publishable for client; secret never in client) |
| Schema / RLS / trigger | `supabase/migrations/000{1..4}_*.sql` |
| Membership check | `public.is_workspace_member(ws_id)` |
| Realtime tables | `supabase_realtime` publication (migration 0004) |
| Type generation | `supabase gen types typescript` |
| Auth toggle | Dashboard → Authentication → Providers (Email, confirm OFF) |
