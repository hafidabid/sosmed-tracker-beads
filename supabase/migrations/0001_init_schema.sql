-- 0001_init_schema.sql
-- Core multi-tenant schema for the Nicslab Social Media Tracker.
-- All tables key on workspace_id (not user_id) so a workspace's data can later
-- be shared by multiple members. Cascade delete flows from platforms: deleting
-- a platform removes its ideas, planner posts, and follower rows.
-- See docs/supabase.md §2.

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
