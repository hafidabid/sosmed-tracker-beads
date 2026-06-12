-- 0002_rls_policies.sql
-- Row Level Security: the real security boundary. A helper function checks
-- workspace membership; every data policy reuses it. See docs/supabase.md §3.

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
-- with check prevents inserting/updating a row into a workspace you don't belong to.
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
