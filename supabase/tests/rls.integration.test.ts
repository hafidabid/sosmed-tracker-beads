/**
 * RLS integration test — runs ONLY against a real Supabase instance.
 *
 * The user has no local Supabase CLI / Docker, so this suite SKIPS entirely
 * unless SUPABASE_TEST_URL is set. It is invoked manually via the integration
 * config (vitest.integration.config.ts, node env) once a real (local or cloud)
 * Supabase project is reachable.
 *
 * Required env vars (all must point at the SAME Supabase project):
 *   SUPABASE_TEST_URL            - e.g. http://localhost:54321 or https://<ref>.supabase.co
 *   SUPABASE_TEST_ANON_KEY       - the anon / publishable key for that project
 *   SUPABASE_TEST_USER_A_EMAIL   - a pre-seeded confirmed user (workspace owner A)
 *   SUPABASE_TEST_USER_A_PASSWORD
 *   SUPABASE_TEST_USER_B_EMAIL   - a second pre-seeded confirmed user (B)
 *   SUPABASE_TEST_USER_B_PASSWORD
 *
 * Pre-seed: create users A and B (Dashboard → Auth → Add user, or app signup).
 * The 0003 signup trigger gives each exactly one workspace + membership. Email
 * confirmation should be OFF (docs/supabase.md §6) so password sign-in works.
 *
 * What it verifies (maps to docs/supabase.md §10 checklist):
 *   (a) AE1  — a user has exactly one workspace via workspace_members.
 *   (b) AE2  — user B cannot SELECT a platform that user A inserted (RLS).
 *   (c) AE4  — deleting a platform cascades its planner_posts and ideas.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Database } from '../../src/lib/database.types'

const URL = process.env.SUPABASE_TEST_URL
const ANON = process.env.SUPABASE_TEST_ANON_KEY
const A_EMAIL = process.env.SUPABASE_TEST_USER_A_EMAIL
const A_PASSWORD = process.env.SUPABASE_TEST_USER_A_PASSWORD
const B_EMAIL = process.env.SUPABASE_TEST_USER_B_EMAIL
const B_PASSWORD = process.env.SUPABASE_TEST_USER_B_PASSWORD

// Only run when a real instance + both user credentials are present.
const RUN = !!(URL && ANON && A_EMAIL && A_PASSWORD && B_EMAIL && B_PASSWORD)

describe.skipIf(!RUN)('RLS', () => {
  let clientA: SupabaseClient<Database>
  let clientB: SupabaseClient<Database>
  let workspaceA: string

  // Each client gets its own auth storage so the two sessions don't collide.
  function makeClient(): SupabaseClient<Database> {
    return createClient<Database>(URL!, ANON!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }

  beforeAll(async () => {
    clientA = makeClient()
    clientB = makeClient()

    const a = await clientA.auth.signInWithPassword({
      email: A_EMAIL!,
      password: A_PASSWORD!,
    })
    expect(a.error, a.error?.message).toBeNull()

    const b = await clientB.auth.signInWithPassword({
      email: B_EMAIL!,
      password: B_PASSWORD!,
    })
    expect(b.error, b.error?.message).toBeNull()
  })

  it('(a) user A has exactly one workspace via workspace_members', async () => {
    const { data, error } = await clientA
      .from('workspace_members')
      .select('workspace_id')

    expect(error).toBeNull()
    expect(data).toHaveLength(1)
    workspaceA = data![0].workspace_id
    expect(workspaceA).toBeTruthy()
  })

  it("(b) user B cannot SELECT user A's platform (RLS denial)", async () => {
    // A inserts a platform in their own workspace.
    const platformName = `rls-test-${Date.now()}`
    const inserted = await clientA
      .from('platforms')
      .insert({ workspace_id: workspaceA, name: platformName })
      .select()
      .single()

    expect(inserted.error, inserted.error?.message).toBeNull()
    const platformId = inserted.data!.id

    // A can read it back.
    const seenByA = await clientA
      .from('platforms')
      .select('id')
      .eq('id', platformId)
    expect(seenByA.error).toBeNull()
    expect(seenByA.data).toHaveLength(1)

    // B sees zero rows — RLS hides A's platform (no error, just empty).
    const seenByB = await clientB
      .from('platforms')
      .select('id')
      .eq('id', platformId)
    expect(seenByB.error).toBeNull()
    expect(seenByB.data).toHaveLength(0)

    // cleanup
    await clientA.from('platforms').delete().eq('id', platformId)
  })

  it('(c) deleting a platform cascades its planner_posts and ideas', async () => {
    // Create a platform, then an idea + a planner post tagged to it.
    const platform = await clientA
      .from('platforms')
      .insert({ workspace_id: workspaceA, name: `cascade-${Date.now()}` })
      .select()
      .single()
    expect(platform.error, platform.error?.message).toBeNull()
    const platformId = platform.data!.id

    const idea = await clientA
      .from('ideas')
      .insert({
        workspace_id: workspaceA,
        platform_id: platformId,
        theme: 'cascade idea',
      })
      .select()
      .single()
    expect(idea.error, idea.error?.message).toBeNull()
    const ideaId = idea.data!.id

    const post = await clientA
      .from('planner_posts')
      .insert({
        workspace_id: workspaceA,
        platform_id: platformId,
        post_date: '2026-03-14',
        post_month: 'March',
        theme: 'cascade post',
      })
      .select()
      .single()
    expect(post.error, post.error?.message).toBeNull()
    const postId = post.data!.id

    // Delete the platform — FK cascade should remove the idea and the post.
    const del = await clientA.from('platforms').delete().eq('id', platformId)
    expect(del.error, del.error?.message).toBeNull()

    const remainingIdea = await clientA
      .from('ideas')
      .select('id')
      .eq('id', ideaId)
    expect(remainingIdea.data).toHaveLength(0)

    const remainingPost = await clientA
      .from('planner_posts')
      .select('id')
      .eq('id', postId)
    expect(remainingPost.data).toHaveLength(0)
  })
})
