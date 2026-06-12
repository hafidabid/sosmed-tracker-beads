-- 0004_realtime.sql
-- Enable Postgres-change broadcasts on the data tables so edits propagate live
-- across sessions in the same workspace. RLS still applies to realtime — users
-- only receive changes they're allowed to read. See docs/supabase.md §5.

alter publication supabase_realtime add table public.platforms;
alter publication supabase_realtime add table public.ideas;
alter publication supabase_realtime add table public.planner_posts;
alter publication supabase_realtime add table public.follower_targets;
alter publication supabase_realtime add table public.followers_tracking;
