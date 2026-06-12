-- seed.sql
-- Optional seed for local/dev. Pre-populates the 5 default platforms for a test
-- workspace. See docs/supabase.md §7.
--
-- Platforms are workspace-scoped, and workspaces are created by the signup
-- trigger (0003). So seed AFTER a test user + workspace exist, then replace the
-- :ws placeholder below with that workspace's id.
--
-- Example (run via `psql -v ws="'<workspace-uuid>'" -f supabase/seed.sql`):

insert into public.platforms (workspace_id, name) values
  (:ws, 'Facebook'),
  (:ws, 'Instagram'),
  (:ws, 'X'),
  (:ws, 'YouTube'),
  (:ws, 'LinkedIn')
on conflict do nothing;
