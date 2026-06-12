/**
 * React Query hooks for the split follower tables. Workspace id is read
 * internally via `useWorkspaceId()`. Both reads are year-scoped, so the year is
 * part of the cache key:
 *   targets  → ['followers','targets',workspaceId,year]
 *   tracking → ['followers','tracking',workspaceId,year]
 *
 * `useFollowers(year)` bundles both queries into one ergonomic return shape.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query';
import { useWorkspaceId } from '@/features/auth/useWorkspace';
import {
  listTargets,
  listTracking,
  setMonthlyActual,
  setTarget,
  type FollowerTarget,
  type FollowerTracking,
} from '../queries/followers';

/** Stable cache key for a workspace+year's yearly targets. */
export const followerTargetsKey = (workspaceId: string, year: number) =>
  ['followers', 'targets', workspaceId, year] as const;

/** Stable cache key for a workspace+year's monthly actuals. */
export const followerTrackingKey = (workspaceId: string, year: number) =>
  ['followers', 'tracking', workspaceId, year] as const;

export interface UseFollowersResult {
  targets: FollowerTarget[];
  tracking: FollowerTracking[];
  isLoading: boolean;
}

/** Bundled targets + tracking queries for a given year. */
export function useFollowers(year: number): UseFollowersResult {
  const workspaceId = useWorkspaceId();

  const targetsQuery = useQuery({
    queryKey: followerTargetsKey(workspaceId, year),
    queryFn: () => listTargets(workspaceId, year),
  });

  const trackingQuery = useQuery({
    queryKey: followerTrackingKey(workspaceId, year),
    queryFn: () => listTracking(workspaceId, year),
  });

  return {
    targets: targetsQuery.data ?? [],
    tracking: trackingQuery.data ?? [],
    isLoading: targetsQuery.isLoading || trackingQuery.isLoading,
  };
}

/** Upsert a yearly target for a platform; invalidates that year's targets. */
export function useSetTarget(): UseMutationResult<
  FollowerTarget,
  Error,
  { platformId: string; year: number; target: number }
> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ platformId, year, target }) =>
      setTarget(workspaceId, platformId, year, target),
    onSuccess: (_data, { year }) => {
      void qc.invalidateQueries({
        queryKey: followerTargetsKey(workspaceId, year),
      });
    },
  });
}

/** Upsert a monthly actual for a platform; invalidates that year's tracking. */
export function useSetMonthlyActual(): UseMutationResult<
  FollowerTracking,
  Error,
  { platformId: string; year: number; month: string; actual: number }
> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ platformId, year, month, actual }) =>
      setMonthlyActual(workspaceId, platformId, year, month, actual),
    onSuccess: (_data, { year }) => {
      void qc.invalidateQueries({
        queryKey: followerTrackingKey(workspaceId, year),
      });
    },
  });
}
