/**
 * Offline unit tests for the platform React Query hooks. Mocks the underlying
 * query module and useWorkspaceId; renders with a fresh QueryClientProvider.
 */
import * as React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/features/auth/useWorkspace', () => ({
  useWorkspaceId: () => 'ws-1',
}));

vi.mock('../queries/platforms', () => ({
  listPlatforms: vi.fn(),
  addPlatform: vi.fn(),
  deletePlatform: vi.fn(),
}));

import { listPlatforms, addPlatform, deletePlatform } from '../queries/platforms';
import { usePlatforms, useAddPlatform, useDeletePlatform } from './usePlatforms';

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('usePlatforms', () => {
  it('returns the listed platforms for the workspace', async () => {
    vi.mocked(listPlatforms).mockResolvedValue([{ id: 'p1' } as never]);
    const { result } = renderHook(() => usePlatforms(), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listPlatforms).toHaveBeenCalledWith('ws-1');
    expect(result.current.data).toEqual([{ id: 'p1' }]);
  });
});

describe('useAddPlatform', () => {
  it('calls addPlatform with workspace id and name', async () => {
    vi.mocked(addPlatform).mockResolvedValue({ id: 'p1' } as never);
    const { result } = renderHook(() => useAddPlatform(), { wrapper: wrapper() });
    result.current.mutate('IG');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(addPlatform).toHaveBeenCalledWith('ws-1', 'IG');
  });
});

describe('useDeletePlatform', () => {
  it('calls deletePlatform with the id', async () => {
    vi.mocked(deletePlatform).mockResolvedValue(undefined);
    const { result } = renderHook(() => useDeletePlatform(), { wrapper: wrapper() });
    result.current.mutate('p1');
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(deletePlatform).toHaveBeenCalledWith('p1');
  });
});
