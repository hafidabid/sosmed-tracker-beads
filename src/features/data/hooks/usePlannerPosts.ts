/**
 * React Query hooks for planner posts. Workspace id is read internally via
 * `useWorkspaceId()`; cache key is `['plannerPosts', workspaceId]`.
 *
 * `usePlannerPosts()` returns ALL posts for the workspace — year/month/platform
 * filtering happens in components against the Zustand filter store, not here, so
 * every module shares one cached list.
 *
 * Promote/demote mutations cross the ideas↔posts boundary, so they invalidate
 * BOTH the `plannerPosts` and `ideas` caches.
 */
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
  type UseQueryResult,
} from '@tanstack/react-query';
import { useWorkspaceId } from '@/features/auth/useWorkspace';
import type { TablesUpdate } from '@/lib/database.types';
import { ideasKey } from './useIdeas';
import {
  addPlannerPost,
  deletePlannerPost,
  demotePostToIdea,
  listPlannerPosts,
  promoteIdeaToPost,
  updatePlannerPost,
  type AddPlannerPostInput,
  type PlannerPost,
  type PromoteOptions,
} from '../queries/plannerPosts';
import type { Idea } from '../queries/ideas';

/** Stable cache key for a workspace's planner-post list. */
export const plannerPostsKey = (workspaceId: string) =>
  ['plannerPosts', workspaceId] as const;

/** List query: ALL planner posts for the active workspace. */
export function usePlannerPosts(): UseQueryResult<PlannerPost[]> {
  const workspaceId = useWorkspaceId();
  return useQuery({
    queryKey: plannerPostsKey(workspaceId),
    queryFn: () => listPlannerPosts(workspaceId),
  });
}

/** Create a planner post (derives post_month); invalidates the post list. */
export function useAddPlannerPost(): UseMutationResult<
  PlannerPost,
  Error,
  AddPlannerPostInput
> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AddPlannerPostInput) =>
      addPlannerPost(workspaceId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: plannerPostsKey(workspaceId) });
    },
  });
}

/** Patch a planner post (re-derives post_month on date change). */
export function useUpdatePlannerPost(): UseMutationResult<
  PlannerPost,
  Error,
  { id: string; patch: TablesUpdate<'planner_posts'> }
> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }) => updatePlannerPost(id, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: plannerPostsKey(workspaceId) });
    },
  });
}

/** Delete a planner post by id; invalidates the post list. */
export function useDeletePlannerPost(): UseMutationResult<void, Error, string> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deletePlannerPost(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: plannerPostsKey(workspaceId) });
    },
  });
}

/**
 * Promote an idea to a planner post (insert post + delete idea). Caller passes
 * the idea, the workspace's platforms (for "Multiple" resolution), and the
 * date/status/goal. Invalidates BOTH posts and ideas.
 */
export function usePromoteIdea(): UseMutationResult<
  PlannerPost,
  Error,
  { idea: Idea; platforms: { id: string }[]; options: PromoteOptions }
> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ idea, platforms, options }) =>
      promoteIdeaToPost(workspaceId, idea, platforms, options),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: plannerPostsKey(workspaceId) });
      void qc.invalidateQueries({ queryKey: ideasKey(workspaceId) });
    },
  });
}

/**
 * Demote a planner post back to an idea (insert idea + delete post).
 * Invalidates BOTH posts and ideas.
 */
export function useDemotePost(): UseMutationResult<Idea, Error, PlannerPost> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (post: PlannerPost) => demotePostToIdea(workspaceId, post),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: plannerPostsKey(workspaceId) });
      void qc.invalidateQueries({ queryKey: ideasKey(workspaceId) });
    },
  });
}
