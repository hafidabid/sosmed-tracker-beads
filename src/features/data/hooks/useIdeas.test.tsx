/**
 * Offline unit tests for the idea React Query hooks.
 */
import * as React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/features/auth/useWorkspace', () => ({
  useWorkspaceId: () => 'ws-1',
}));

vi.mock('../queries/ideas', () => ({
  listIdeas: vi.fn(),
  addIdea: vi.fn(),
  updateIdea: vi.fn(),
  deleteIdea: vi.fn(),
}));

import { listIdeas, addIdea, updateIdea, deleteIdea } from '../queries/ideas';
import { useIdeas, useAddIdea, useUpdateIdea, useDeleteIdea } from './useIdeas';

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useIdeas', () => {
  it('lists ideas for the workspace', async () => {
    vi.mocked(listIdeas).mockResolvedValue([{ id: 'i1' } as never]);
    const { result } = renderHook(() => useIdeas(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listIdeas).toHaveBeenCalledWith('ws-1');
    expect(result.current.data).toEqual([{ id: 'i1' }]);
  });
});

describe('useAddIdea', () => {
  it('calls addIdea with workspace id and input', async () => {
    vi.mocked(addIdea).mockResolvedValue({ id: 'i1' } as never);
    const input = { theme: 'T', platform_id: null, reference_url: null, notes: null };
    const { result } = renderHook(() => useAddIdea(), { wrapper: wrapper() });
    result.current.mutate(input);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(addIdea).toHaveBeenCalledWith('ws-1', input);
  });
});

describe('useUpdateIdea', () => {
  it('calls updateIdea with id and patch', async () => {
    vi.mocked(updateIdea).mockResolvedValue({ id: 'i1' } as never);
    const { result } = renderHook(() => useUpdateIdea(), { wrapper: wrapper() });
    result.current.mutate({ id: 'i1', patch: { theme: 'X' } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(updateIdea).toHaveBeenCalledWith('i1', { theme: 'X' });
  });
});

describe('useDeleteIdea', () => {
  it('calls deleteIdea with id', async () => {
    vi.mocked(deleteIdea).mockResolvedValue(undefined);
    const { result } = renderHook(() => useDeleteIdea(), { wrapper: wrapper() });
    result.current.mutate('i1');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(deleteIdea).toHaveBeenCalledWith('i1');
  });
});
