/**
 * useRealtimeSync — workspace-scoped Supabase Realtime → React Query bridge (R8).
 *
 * Mount this ONCE high in the authenticated tree. It opens a single channel and
 * subscribes to postgres_changes on the five data tables, each filtered to the
 * active workspace_id. On any change it invalidates the matching React Query
 * cache key(s) so every open module refetches and converges.
 *
 * Resilient by design: a channel/subscribe error is swallowed (logged) rather
 * than thrown — losing realtime degrades to manual refetch, it must not crash
 * the app. The channel is removed on unmount / workspace change.
 *
 * Cache-key mapping (must match the hooks):
 *   platforms          → ['platforms', wsId]
 *   ideas              → ['ideas', wsId]
 *   planner_posts      → ['plannerPosts', wsId]
 *   follower_targets   → ['followers','targets', wsId]  (year-agnostic prefix)
 *   followers_tracking → ['followers','tracking', wsId] (year-agnostic prefix)
 */
import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useWorkspaceId } from '@/features/auth/useWorkspace';
import { supabase } from '@/lib/supabase';

/** Table name → the React Query key (prefix) to invalidate on change. */
const TABLE_KEYS: Record<string, (wsId: string) => readonly unknown[]> = {
  platforms: (wsId) => ['platforms', wsId],
  ideas: (wsId) => ['ideas', wsId],
  planner_posts: (wsId) => ['plannerPosts', wsId],
  // Year is the 4th key segment; invalidating the prefix hits all years.
  follower_targets: (wsId) => ['followers', 'targets', wsId],
  followers_tracking: (wsId) => ['followers', 'tracking', wsId],
};

export function useRealtimeSync(): void {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();

  React.useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    try {
      channel = supabase.channel(`workspace:${workspaceId}`);

      for (const table of Object.keys(TABLE_KEYS)) {
        channel.on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table,
            filter: `workspace_id=eq.${workspaceId}`,
          },
          () => {
            void qc.invalidateQueries({
              queryKey: TABLE_KEYS[table](workspaceId),
            });
          }
        );
      }

      channel.subscribe();
    } catch {
      // Realtime unavailable — degrade gracefully to manual refetch.
      channel = null;
    }

    return () => {
      if (channel) {
        try {
          void supabase.removeChannel(channel);
        } catch {
          // ignore teardown errors
        }
      }
    };
  }, [workspaceId, qc]);
}
