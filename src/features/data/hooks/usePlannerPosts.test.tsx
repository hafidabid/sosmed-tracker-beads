/**
 * Offline unit tests for the planner-post React Query hooks.
 */
import * as React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/features/auth/useWorkspace', () => ({
  useWorkspaceId: () => 'ws-1',
}));

vi.mock('../queries/plannerPosts', () => ({
  listPlannerPosts: vi.fn(),
  addPlannerPost: vi.fn(),
  updatePlannerPost: vi.fn(),
  deletePlannerPost: vi.fn(),
  promoteIdeaToPost: vi.fn(),
  demotePostToIdea: vi.fn(),
}));

import {
  listPlannerPosts,
  addPlannerPost,
  updatePlannerPost,
  deletePlannerPost,
  promoteIdeaToPost,
  demotePostToIdea,
} from '../queries/plannerPosts';
import {
  usePlannerPosts,
  useAddPlannerPost,
  useUpdatePlannerPost,
  useDeletePlannerPost,
  usePromoteIdea,
  useDemotePost,
} from './usePlannerPosts';

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('usePlannerPosts', () => {
  it('lists posts for the workspace', async () => {
    vi.mocked(listPlannerPosts).mockResolvedValue([{ id: 'po1' } as never]);
    const { result } = renderHook(() => usePlannerPosts(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listPlannerPosts).toHaveBeenCalledWith('ws-1');
    expect(result.current.data).toEqual([{ id: 'po1' }]);
  });
});

describe('useAddPlannerPost', () => {
  it('calls addPlannerPost with workspace id and input', async () => {
    vi.mocked(addPlannerPost).mockResolvedValue({ id: 'po1' } as never);
    const input = { platform_id: 'p1', post_date: '2026-03-14', theme: 'T' };
    const { result } = renderHook(() => useAddPlannerPost(), { wrapper: wrapper() });
    result.current.mutate(input);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(addPlannerPost).toHaveBeenCalledWith('ws-1', input);
  });
});

describe('useUpdatePlannerPost', () => {
  it('calls updatePlannerPost with id and patch', async () => {
    vi.mocked(updatePlannerPost).mockResolvedValue({ id: 'po1' } as never);
    const { result } = renderHook(() => useUpdatePlannerPost(), { wrapper: wrapper() });
    result.current.mutate({ id: 'po1', patch: { status: 'Publish' } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(updatePlannerPost).toHaveBeenCalledWith('po1', { status: 'Publish' });
  });
});

describe('useDeletePlannerPost', () => {
  it('calls deletePlannerPost with id', async () => {
    vi.mocked(deletePlannerPost).mockResolvedValue(undefined);
    const { result } = renderHook(() => useDeletePlannerPost(), { wrapper: wrapper() });
    result.current.mutate('po1');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(deletePlannerPost).toHaveBeenCalledWith('po1');
  });
});

describe('usePromoteIdea', () => {
  it('calls promoteIdeaToPost with workspace id, idea, platforms, options', async () => {
    vi.mocked(promoteIdeaToPost).mockResolvedValue({ id: 'po1' } as never);
    const idea = { id: 'i1' } as never;
    const platforms = [{ id: 'p1' }];
    const options = { post_date: '2026-03-14', status: 'Planned' };
    const { result } = renderHook(() => usePromoteIdea(), { wrapper: wrapper() });
    result.current.mutate({ idea, platforms, options });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(promoteIdeaToPost).toHaveBeenCalledWith('ws-1', idea, platforms, options);
  });
});

describe('useDemotePost', () => {
  it('calls demotePostToIdea with workspace id and post', async () => {
    vi.mocked(demotePostToIdea).mockResolvedValue({ id: 'i1' } as never);
    const post = { id: 'po1' } as never;
    const { result } = renderHook(() => useDemotePost(), { wrapper: wrapper() });
    result.current.mutate(post);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(demotePostToIdea).toHaveBeenCalledWith('ws-1', post);
  });
});
