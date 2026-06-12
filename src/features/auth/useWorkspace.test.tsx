import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as React from 'react';

const { limit, eq, from } = vi.hoisted(() => {
  const limit = vi.fn();
  const eq = vi.fn(() => ({ limit }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { limit, eq, from };
});

vi.mock('@/lib/supabase', () => ({
  supabase: { from },
}));

vi.mock('./useAuth', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

import { WorkspaceProvider } from './WorkspaceProvider';
import { useWorkspaceId, useWorkspace } from './useWorkspace';

beforeEach(() => {
  vi.clearAllMocks();
});

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return (
    <QueryClientProvider client={client}>
      <WorkspaceProvider>{children}</WorkspaceProvider>
    </QueryClientProvider>
  );
}

describe('useWorkspaceId', () => {
  it('returns the workspace id from the first membership row', async () => {
    limit.mockResolvedValue({
      data: [{ workspace_id: 'ws-42' }],
      error: null,
    });

    const { result } = renderHook(() => useWorkspaceId(), { wrapper });

    await waitFor(() => expect(result.current).toBe('ws-42'));
    expect(from).toHaveBeenCalledWith('workspace_members');
    expect(eq).toHaveBeenCalledWith('user_id', 'user-1');
  });

  it('exposes the full context with a loading flag via useWorkspace', async () => {
    limit.mockResolvedValue({
      data: [{ workspace_id: 'ws-42' }],
      error: null,
    });

    const { result } = renderHook(() => useWorkspace(), { wrapper });

    await waitFor(() => expect(result.current.workspaceId).toBe('ws-42'));
    expect(result.current.loading).toBe(false);
  });

  it('throws when used outside a WorkspaceProvider', () => {
    expect(() => renderHook(() => useWorkspaceId())).toThrow(
      /must be used within a <WorkspaceProvider>/
    );
  });
});
