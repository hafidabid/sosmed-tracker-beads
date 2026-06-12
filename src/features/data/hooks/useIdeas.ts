/**
 * React Query hooks for ideas. Workspace id is read internally via
 * `useWorkspaceId()`; cache key is `['ideas', workspaceId]`.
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
import {
  addIdea,
  deleteIdea,
  listIdeas,
  updateIdea,
  type AddIdeaInput,
  type Idea,
} from '../queries/ideas';

/** Stable cache key for a workspace's idea list. */
export const ideasKey = (workspaceId: string) =>
  ['ideas', workspaceId] as const;

/** List query: all ideas for the active workspace. */
export function useIdeas(): UseQueryResult<Idea[]> {
  const workspaceId = useWorkspaceId();
  return useQuery({
    queryKey: ideasKey(workspaceId),
    queryFn: () => listIdeas(workspaceId),
  });
}

/** Create an idea; invalidates the idea list. */
export function useAddIdea(): UseMutationResult<Idea, Error, AddIdeaInput> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AddIdeaInput) => addIdea(workspaceId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ideasKey(workspaceId) });
    },
  });
}

/** Patch an idea by id; invalidates the idea list. */
export function useUpdateIdea(): UseMutationResult<
  Idea,
  Error,
  { id: string; patch: TablesUpdate<'ideas'> }
> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, patch }) => updateIdea(id, patch),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ideasKey(workspaceId) });
    },
  });
}

/** Delete an idea by id; invalidates the idea list. */
export function useDeleteIdea(): UseMutationResult<void, Error, string> {
  const workspaceId = useWorkspaceId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteIdea(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ideasKey(workspaceId) });
    },
  });
}
