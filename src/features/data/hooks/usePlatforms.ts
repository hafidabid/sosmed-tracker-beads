/**
 * React Query hooks for platforms. Workspace id is read internally via
 * `useWorkspaceId()`; cache key is `['platforms', workspaceId]`.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useWorkspaceId } from '@/features/auth/useWorkspace';
import {
  addPlatform,
  deletePlatform,
  listPlatforms,
  type Platform,
} from '../queries/platforms';

/** Stable cache key for a workspace's platform list. */
export const platformsKey = (workspaceId: string) =>
  ['platforms', workspaceId] as const;

/** List query: all platforms for the active workspace. */
export function usePlatforms(): UseQueryResult<Platform[]> {
  const workspaceId = useWorkspaceId();
  return useQuery({
    queryKey: platformsKey(workspaceId),
    queryFn: () => listPlatforms(workspaceId),
  });
}

/** Add a platform by name; invalidates the platform list on success. */
export function useAddPlatform(): UseMutationResult<Platform, Error, string> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => addPlatform(workspaceId, name),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: platformsKey(workspaceId) });
    },
  });
}

/**
 * Delete a platform by id. The server cascade also removes its ideas, posts and
 * follower rows, so every dependent cache is invalidated too.
 */
export function useDeletePlatform(): UseMutationResult<void, Error, string> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePlatform(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: platformsKey(workspaceId) });
      void qc.invalidateQueries({ queryKey: ['ideas', workspaceId] });
      void qc.invalidateQueries({ queryKey: ['plannerPosts', workspaceId] });
      void qc.invalidateQueries({ queryKey: ['followers'] });
    },
  });
}
