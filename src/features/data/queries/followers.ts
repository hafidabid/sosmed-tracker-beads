/**
 * Followers query functions — data access for the split follower tables:
 *   - `follower_targets`   : one yearly target per (workspace, platform, year).
 *   - `followers_tracking` : one monthly actual per (workspace, platform, year, month).
 *
 * Both setters UPSERT on their unique constraint so editing a cell is idempotent.
 * All reads are filtered by workspace_id AND year (the Settings/Dashboard views
 * are always year-scoped).
 */
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';

export type FollowerTarget = Tables<'follower_targets'>;
export type FollowerTracking = Tables<'followers_tracking'>;

/** List yearly follower targets for a workspace + year. */
export async function listTargets(
  wsId: string,
  year: number
): Promise<FollowerTarget[]> {
  const { data, error } = await supabase
    .from('follower_targets')
    .select('*')
    .eq('workspace_id', wsId)
    .eq('year', year);
  if (error) throw error;
  return data ?? [];
}

/** List monthly follower actuals for a workspace + year. */
export async function listTracking(
  wsId: string,
  year: number
): Promise<FollowerTracking[]> {
  const { data, error } = await supabase
    .from('followers_tracking')
    .select('*')
    .eq('workspace_id', wsId)
    .eq('year', year);
  if (error) throw error;
  return data ?? [];
}

/**
 * Upsert the yearly target for a platform.
 * Conflict target: the (workspace_id, platform_id, year) unique constraint.
 */
export async function setTarget(
  wsId: string,
  platformId: string,
  year: number,
  target: number
): Promise<FollowerTarget> {
  const { data, error } = await supabase
    .from('follower_targets')
    .upsert(
      { workspace_id: wsId, platform_id: platformId, year, target },
      { onConflict: 'workspace_id,platform_id,year' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * Upsert the monthly actual for a platform.
 * Conflict target: the (workspace_id, platform_id, year, month) unique constraint.
 */
export async function setMonthlyActual(
  wsId: string,
  platformId: string,
  year: number,
  month: string,
  actual: number
): Promise<FollowerTracking> {
  const { data, error } = await supabase
    .from('followers_tracking')
    .upsert(
      {
        workspace_id: wsId,
        platform_id: platformId,
        year,
        month,
        actual_followers: actual,
      },
      { onConflict: 'workspace_id,platform_id,year,month' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}
