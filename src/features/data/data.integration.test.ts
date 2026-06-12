/**
 * Data-layer integration test (round-trips a planner post against real Supabase).
 *
 * Runs under vitest.integration.config.ts (node env) via
 * `npm run test:integration`. SKIPPED unless a real instance is wired through
 * env. Required environment variables:
 *
 *   SUPABASE_TEST_URL              - Supabase project / local stack URL
 *   SUPABASE_TEST_PUBLISHABLE_KEY  - publishable (anon) key for that instance
 *
 * Preconditions: the 0003 signup trigger is installed and email confirmation is
 * disabled (see docs/supabase.md) so signUp yields a live session immediately,
 * and the membership trigger has created exactly one workspace for the new user.
 *
 * This asserts the core write/read contract the whole app rides on:
 *   addPlannerPost(wsId, …) → listPlannerPosts(wsId) contains it
 *   → its post_month was derived from post_date.
 *
 * NOTE: the query functions import the '@/lib/supabase' singleton, which reads
 * VITE_* browser env that isn't present in node. To keep this test runnable in
 * the node integration env it does NOT import the queries module; it reproduces
 * the same insert/list shape (and the post_month derivation the production path
 * uses via `buildPlannerInsert`/`derivePostMonth`) against a fresh authed client.
 * The pure derivation itself is unit-tested in `queries/plannerPosts.test.ts`.
 */
import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { MONTHS } from '@/lib/constants';

/** Local copy of the production post_month derivation (see plannerPosts.ts). */
function derivePostMonth(postDate: string): string {
  const m = /^\d{4}-(\d{2})/.exec(postDate);
  const monthIndex = m ? Number(m[1]) - 1 : new Date(postDate).getMonth();
  return MONTHS[monthIndex] as string;
}

const url = process.env.SUPABASE_TEST_URL;
const key = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;

describe.skipIf(!url || !key)('planner post round-trip', () => {
  it('inserts a post and reads it back with a derived post_month', async () => {
    const supabase = createClient(url as string, key as string, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const email = `data_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2)}@example.com`;
    const password = 'test-password-123';

    const { data: signUp, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });
    expect(signUpError).toBeNull();
    if (!signUp.session) {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      expect(error).toBeNull();
    }
    const userId = signUp.user?.id;
    expect(userId).toBeTruthy();

    // Resolve the auto-created workspace (membership trigger).
    const { data: members } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', userId as string)
      .limit(1);
    const wsId = members?.[0]?.workspace_id as string;
    expect(wsId).toBeTruthy();

    // A planner post needs a platform (NOT NULL FK). Create one.
    const { data: platform, error: platformError } = await supabase
      .from('platforms')
      .insert({ workspace_id: wsId, name: 'Integration Platform' })
      .select()
      .single();
    expect(platformError).toBeNull();

    const postDate = '2026-03-14';
    const payload = {
      workspace_id: wsId,
      platform_id: platform!.id,
      post_date: postDate,
      post_month: derivePostMonth(postDate),
      theme: 'Round-trip theme',
      status: 'Publish',
    };
    expect(payload.post_month).toBe('March');

    const { data: inserted, error: insertError } = await supabase
      .from('planner_posts')
      .insert(payload)
      .select()
      .single();
    expect(insertError).toBeNull();
    expect(inserted!.post_month).toBe('March');

    // List the workspace's posts and confirm ours is present.
    const { data: posts, error: listError } = await supabase
      .from('planner_posts')
      .select('*')
      .eq('workspace_id', wsId);
    expect(listError).toBeNull();
    const found = posts?.find((p) => p.id === inserted!.id);
    expect(found).toBeTruthy();
    expect(found!.post_month).toBe('March');
    expect(found!.theme).toBe('Round-trip theme');
  });
});
