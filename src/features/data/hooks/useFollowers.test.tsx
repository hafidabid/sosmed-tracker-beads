/**
 * Offline unit tests for the followers React Query hooks.
 */
import * as React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/features/auth/useWorkspace', () => ({
  useWorkspaceId: () => 'ws-1',
}));

vi.mock('../queries/followers', () => ({
  listTargets: vi.fn(),
  listTracking: vi.fn(),
  setTarget: vi.fn(),
  setMonthlyActual: vi.fn(),
}));

import {
  listTargets,
  listTracking,
  setTarget,
  setMonthlyActual,
} from '../queries/followers';
import { useFollowers, useSetTarget, useSetMonthlyActual } from './useFollowers';

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useFollowers', () => {
  it('bundles targets and tracking for the year', async () => {
    vi.mocked(listTargets).mockResolvedValue([{ id: 't1' } as never]);
    vi.mocked(listTracking).mockResolvedValue([{ id: 'tr1' } as never]);
    const { result } = renderHook(() => useFollowers(2026), { wrapper: wrapper() });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(listTargets).toHaveBeenCalledWith('ws-1', 2026);
    expect(listTracking).toHaveBeenCalledWith('ws-1', 2026);
    expect(result.current.targets).toEqual([{ id: 't1' }]);
    expect(result.current.tracking).toEqual([{ id: 'tr1' }]);
  });

  it('defaults to empty arrays while loading', () => {
    vi.mocked(listTargets).mockReturnValue(new Promise(() => {}) as never);
    vi.mocked(listTracking).mockReturnValue(new Promise(() => {}) as never);
    const { result } = renderHook(() => useFollowers(2026), { wrapper: wrapper() });
    expect(result.current.targets).toEqual([]);
    expect(result.current.tracking).toEqual([]);
    expect(result.current.isLoading).toBe(true);
  });
});

describe('useSetTarget', () => {
  it('calls setTarget with workspace id and args', async () => {
    vi.mocked(setTarget).mockResolvedValue({ id: 't1' } as never);
    const { result } = renderHook(() => useSetTarget(), { wrapper: wrapper() });
    result.current.mutate({ platformId: 'p1', year: 2026, target: 1000 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(setTarget).toHaveBeenCalledWith('ws-1', 'p1', 2026, 1000);
  });
});

describe('useSetMonthlyActual', () => {
  it('calls setMonthlyActual with workspace id and args', async () => {
    vi.mocked(setMonthlyActual).mockResolvedValue({ id: 'tr1' } as never);
    const { result } = renderHook(() => useSetMonthlyActual(), { wrapper: wrapper() });
    result.current.mutate({ platformId: 'p1', year: 2026, month: 'March', actual: 500 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(setMonthlyActual).toHaveBeenCalledWith('ws-1', 'p1', 2026, 'March', 500);
  });
});
