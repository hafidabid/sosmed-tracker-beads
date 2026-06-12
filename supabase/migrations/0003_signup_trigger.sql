-- 0003_signup_trigger.sql
-- When a new user signs up, automatically create their workspace and membership
-- so they land in a ready app. See docs/supabase.md §4.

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
