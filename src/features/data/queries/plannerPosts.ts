/**
 * Planner-post query functions — data access for the `planner_posts` table,
 * plus the pure derivation/resolution logic the whole app depends on.
 *
 * Workspace-scoped throughout. Two invariants live here as EXPORTED PURE
 * FUNCTIONS so they are unit-testable without a DB:
 *   - `derivePostMonth(post_date)` — the denormalized `post_month` is recomputed
 *     from `post_date` on every write (all module filters key on month name).
 *   - `resolvePlatformId(ideaPlatformId, platforms)` — a "Multiple" idea
 *     (platform_id === null) resolves to the workspace's FIRST platform when
 *     promoted, because `planner_posts.platform_id` is NOT NULL.
 *
 * The promote/demote helpers are two-step (insert + delete). Supabase has no
 * client-side transaction, so on a partial failure they make a BEST-EFFORT
 * compensating delete and re-throw. ORPHAN RISK: if the compensating step also
 * fails, an extra row may be left behind — documented inline, accepted for the
 * prototype (RLS keeps it workspace-local; a later DB RPC could make it atomic).
 */
import { supabase } from '@/lib/supabase';
import type {
  Tables,
  TablesInsert,
  TablesUpdate,
} from '@/lib/database.types';
import { MONTHS } from '@/lib/constants';
import type { Idea } from './ideas';

export type PlannerPost = Tables<'planner_posts'>;

/**
 * Derive the denormalized month name from an ISO/`YYYY-MM-DD` post_date.
 * Parses the month component directly (index 5..7) to avoid timezone drift from
 * `new Date()`. Falls back to the Date parser for non-`YYYY-MM-DD` inputs.
 */
export function derivePostMonth(postDate: string): string {
  const m = /^\d{4}-(\d{2})/.exec(postDate);
  const monthIndex = m
    ? Number(m[1]) - 1
    : new Date(postDate).getMonth();
  const name = MONTHS[monthIndex];
  if (!name) {
    throw new Error(`Cannot derive post_month from post_date: ${postDate}`);
  }
  return name;
}

/**
 * Resolve a planner-post platform from an idea's (nullable) platform_id.
 * null ("Multiple") → the workspace's FIRST platform. Non-null passes through.
 * Throws if a "Multiple" idea is promoted with zero platforms in the workspace.
 */
export function resolvePlatformId(
  ideaPlatformId: string | null,
  platforms: { id: string }[]
): string {
  if (ideaPlatformId !== null) return ideaPlatformId;
  const first = platforms[0];
  if (!first) {
    throw new Error(
      'Cannot resolve "Multiple" platform: workspace has no platforms'
    );
  }
  return first.id;
}

/** Shape callers pass to create a planner post (post_month is derived for them). */
export interface AddPlannerPostInput {
  platform_id: string;
  post_date: string;
  theme: string;
  reference_url?: string | null;
  notes?: string | null;
  goal?: string;
  status?: string;
  metric_views?: number;
  metric_likes?: number;
  metric_comments?: number;
  metric_reposts?: number;
  metric_saved?: number;
}

/**
 * PURE insert-payload builder. Sets `workspace_id` and derives `post_month` from
 * `post_date`. Exported for unit tests (assert the payload without a DB).
 */
export function buildPlannerInsert(
  wsId: string,
  input: AddPlannerPostInput
): TablesInsert<'planner_posts'> {
  return {
    ...input,
    workspace_id: wsId,
    post_month: derivePostMonth(input.post_date),
  };
}

/**
 * PURE update-payload builder. Re-derives `post_month` ONLY when `post_date` is
 * part of the patch (keeps the denormalized field in sync on date edits).
 */
export function buildPlannerUpdate(
  patch: TablesUpdate<'planner_posts'>
): TablesUpdate<'planner_posts'> {
  if (patch.post_date) {
    return { ...patch, post_month: derivePostMonth(patch.post_date) };
  }
  return patch;
}

/** List ALL planner posts for a workspace (modules filter by year/month locally). */
export async function listPlannerPosts(wsId: string): Promise<PlannerPost[]> {
  const { data, error } = await supabase
    .from('planner_posts')
    .select('*')
    .eq('workspace_id', wsId)
    .order('post_date', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/** Insert a planner post; `post_month` is derived from `post_date`. */
export async function addPlannerPost(
  wsId: string,
  input: AddPlannerPostInput
): Promise<PlannerPost> {
  const { data, error } = await supabase
    .from('planner_posts')
    .insert(buildPlannerInsert(wsId, input))
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Patch a planner post; re-derives `post_month` when `post_date` is present. */
export async function updatePlannerPost(
  id: string,
  patch: TablesUpdate<'planner_posts'>
): Promise<PlannerPost> {
  const { data, error } = await supabase
    .from('planner_posts')
    .update(buildPlannerUpdate(patch))
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/** Delete a planner post by id. */
export async function deletePlannerPost(id: string): Promise<void> {
  const { error } = await supabase.from('planner_posts').delete().eq('id', id);
  if (error) throw error;
}

/** Extra fields chosen at promotion time (idea has no date/status/goal). */
export interface PromoteOptions {
  post_date: string;
  status?: string;
  goal?: string;
}

/**
 * Promote an Idea → planner post: INSERT the post (resolving "Multiple" → first
 * platform) THEN DELETE the idea. Best-effort compensation: if the delete fails,
 * roll back the just-inserted post and re-throw.
 *
 * ORPHAN RISK: if the compensating delete of the post ALSO fails, the post is
 * left and the idea remains — duplicate-ish state. Accepted for the prototype.
 */
export async function promoteIdeaToPost(
  wsId: string,
  idea: Idea,
  platforms: { id: string }[],
  opts: PromoteOptions
): Promise<PlannerPost> {
  const post = await addPlannerPost(wsId, {
    platform_id: resolvePlatformId(idea.platform_id, platforms),
    post_date: opts.post_date,
    theme: idea.theme,
    reference_url: idea.reference_url,
    notes: idea.notes,
    goal: opts.goal,
    status: opts.status,
  });

  try {
    const { error } = await supabase.from('ideas').delete().eq('id', idea.id);
    if (error) throw error;
  } catch (err) {
    // Compensate: undo the inserted post so we don't end up with both rows.
    // Best-effort — if this also fails, ORPHAN RISK (post remains).
    await supabase.from('planner_posts').delete().eq('id', post.id);
    throw err;
  }

  return post;
}

/**
 * Demote a planner post → Idea: INSERT the idea THEN DELETE the post. Best-effort
 * compensation: if the delete fails, roll back the just-inserted idea and
 * re-throw.
 *
 * ORPHAN RISK: if the compensating delete of the idea ALSO fails, both rows
 * remain. Accepted for the prototype.
 */
export async function demotePostToIdea(
  wsId: string,
  post: PlannerPost
): Promise<Idea> {
  const { data: idea, error: insertError } = await supabase
    .from('ideas')
    .insert({
      workspace_id: wsId,
      platform_id: post.platform_id,
      theme: post.theme,
      reference_url: post.reference_url,
      notes: post.notes,
    })
    .select()
    .single();
  if (insertError) throw insertError;

  try {
    const { error } = await supabase
      .from('planner_posts')
      .delete()
      .eq('id', post.id);
    if (error) throw error;
  } catch (err) {
    // Compensate: undo the inserted idea. Best-effort — ORPHAN RISK if it fails.
    await supabase.from('ideas').delete().eq('id', idea.id);
    throw err;
  }

  return idea;
}
