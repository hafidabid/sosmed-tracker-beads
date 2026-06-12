/**
 * Platform query functions — pure-ish data access for the `platforms` table.
 *
 * Every function is workspace-scoped: list filters by `workspace_id`, add sets
 * it. Delete is by id only (RLS + the foreign-key cascade on `platform_id`
 * handle scoping and the cascade of ideas/posts/targets/tracking server-side).
 *
 * These functions take no `supabase` arg by default (they import the singleton),
 * but keep all logic side-effect-free aside from the network call so the hooks
 * layer can stay thin. Tests mock `@/lib/supabase`.
 */
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';

export type Platform = Tables<'platforms'>;

/** List all platforms for a workspace, oldest first (stable ordering). */
export async function listPlatforms(wsId: string): Promise<Platform[]> {
  const { data, error } = await supabase
    .from('platforms')
    .select('*')
    .eq('workspace_id', wsId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/** Insert a platform under a workspace; returns the created row. */
export async function addPlatform(
  wsId: string,
  name: string
): Promise<Platform> {
  const { data, error } = await supabase
    .from('platforms')
    .insert({ workspace_id: wsId, name })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Delete a platform by id. The DB foreign keys cascade-delete the platform's
 * ideas, planner_posts, follower_targets and followers_tracking rows.
 */
export async function deletePlatform(id: string): Promise<void> {
  const { error } = await supabase.from('platforms').delete().eq('id', id);
  if (error) throw error;
}
