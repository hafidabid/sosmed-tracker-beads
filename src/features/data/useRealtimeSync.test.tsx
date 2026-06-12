/**
 * Offline unit tests for useRealtimeSync. Mocks supabase.channel/removeChannel
 * and useWorkspaceId; renders inside a QueryClientProvider.
 */
import * as React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const { channel, on, subscribe, channelFn, removeChannel } = vi.hoisted(() => {
  const on = vi.fn(() => channelObj);
  const subscribe = vi.fn(() => ({}));
  const channelObj = { on, subscribe };
  const channelFn = vi.fn(() => channelObj);
  const removeChannel = vi.fn();
  return { channel: channelObj, on, subscribe, channelFn, removeChannel };
});

vi.mock('@/features/auth/useWorkspace', () => ({
  useWorkspaceId: () => 'ws-1',
}));

vi.mock('@/lib/supabase', () => ({
  supabase: { channel: channelFn, removeChannel },
}));

import { useRealtimeSync } from './useRealtimeSync';

function wrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useRealtimeSync', () => {
  it('opens a workspace channel, subscribes to all five tables, and invalidates on change', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const spy = vi.spyOn(qc, 'invalidateQueries');
    function Wrap({ children }: { children: React.ReactNode }) {
      return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    }
    renderHook(() => useRealtimeSync(), { wrapper: Wrap });

    expect(channelFn).toHaveBeenCalledWith('workspace:ws-1');
    expect(on).toHaveBeenCalledTimes(5);
    expect(subscribe).toHaveBeenCalledTimes(1);

    // Invoke a registered change callback and assert it invalidates the key.
    const calls = on.mock.calls as unknown as unknown[][];
    const platformsCall = calls.find(
      (c) => (c[1] as { table: string }).table === 'platforms'
    );
    expect(platformsCall).toBeDefined();
    (platformsCall![2] as () => void)();
    expect(spy).toHaveBeenCalledWith({ queryKey: ['platforms', 'ws-1'] });
  });

  it('removes the channel on unmount', () => {
    const { unmount } = renderHook(() => useRealtimeSync(), { wrapper: wrapper() });
    unmount();
    expect(removeChannel).toHaveBeenCalledWith(channel);
  });

  it('degrades gracefully when channel setup throws', () => {
    channelFn.mockImplementationOnce(() => {
      throw new Error('realtime down');
    });
    const { unmount } = renderHook(() => useRealtimeSync(), { wrapper: wrapper() });
    // No channel created, so unmount must not call removeChannel.
    unmount();
    expect(removeChannel).not.toHaveBeenCalled();
  });
});
