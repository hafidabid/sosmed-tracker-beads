/**
 * Auth + workspace-resolution integration test (AE1).
 *
 * Runs under vitest.integration.config.ts (node env) via
 * `npm run test:integration`. SKIPPED unless a real Supabase instance is wired
 * through env. Required environment variables:
 *
 *   SUPABASE_TEST_URL              - Supabase project / local stack URL
 *   SUPABASE_TEST_PUBLISHABLE_KEY  - publishable (anon) key for that instance
 *
 * Preconditions on the instance: the 0003 signup trigger is installed and email
 * confirmation is disabled (see docs/supabase.md) so signUp yields a live
 * session immediately. This test asserts that a fresh signup auto-creates
 * exactly one workspace + one membership (the trigger) and that the membership
 * resolves to a single active workspace.
 */
import { describe, it, expect } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_TEST_URL;
const key = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;

describe.skipIf(!url || !key)('auth signup → workspace resolution', () => {
  it('creates exactly one workspace + membership and resolves it', async () => {
    const supabase = createClient(url as string, key as string, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const email = `u_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2)}@example.com`;
    const password = 'test-password-123';

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp(
      { email, password }
    );
    expect(signUpError).toBeNull();
    const userId = signUpData.user?.id;
    expect(userId).toBeTruthy();

    // Ensure an authenticated session (email confirmation disabled).
    if (!signUpData.session) {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      expect(signInError).toBeNull();
    }

    // The trigger should have created exactly one membership row.
    const { data: members, error: membersError } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', userId as string);
    expect(membersError).toBeNull();
    expect(members).toHaveLength(1);

    const workspaceId = members?.[0]?.workspace_id;
    expect(workspaceId).toBeTruthy();

    // ...and exactly one workspace, resolvable via the same query the
    // WorkspaceProvider uses (first membership row).
    const { data: resolved, error: resolveError } = await supabase
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', userId as string)
      .limit(1);
    expect(resolveError).toBeNull();
    expect(resolved?.[0]?.workspace_id).toBe(workspaceId);

    const { data: workspaces, error: workspacesError } = await supabase
      .from('workspaces')
      .select('id')
      .eq('id', workspaceId as string);
    expect(workspacesError).toBeNull();
    expect(workspaces).toHaveLength(1);
  });
});
