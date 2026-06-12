/**
 * Offline unit tests for useDebouncedMutation with fake timers.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDebouncedMutation } from './useDebouncedMutation';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe('useDebouncedMutation', () => {
  it('updates value immediately on setValue', () => {
    const persist = vi.fn();
    const { result } = renderHook(() => useDebouncedMutation(persist, 1000));

    act(() => result.current.setValue('a'));
    expect(result.current.value).toBe('a');
    expect(persist).not.toHaveBeenCalled();
  });

  it('persists once 1000ms after the last setValue', () => {
    const persist = vi.fn();
    const { result } = renderHook(() => useDebouncedMutation(persist, 1000));

    act(() => result.current.setValue('a'));
    act(() => vi.advanceTimersByTime(999));
    expect(persist).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith('a');
  });

  it('collapses rapid setValue calls into one persist with the latest value', () => {
    const persist = vi.fn();
    const { result } = renderHook(() => useDebouncedMutation(persist, 1000));

    act(() => result.current.setValue('a'));
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.setValue('b'));
    act(() => vi.advanceTimersByTime(500));
    act(() => result.current.setValue('c'));

    // Only after a full idle window from the LAST call does persist fire.
    act(() => vi.advanceTimersByTime(1000));
    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith('c');
  });

  it('flush persists immediately and cancels the pending timer', () => {
    const persist = vi.fn();
    const { result } = renderHook(() => useDebouncedMutation(persist, 1000));

    act(() => result.current.setValue('a'));
    act(() => result.current.flush());
    expect(persist).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith('a');

    // The cancelled timer must not fire a second persist.
    act(() => vi.advanceTimersByTime(2000));
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('flush is a no-op when nothing is pending', () => {
    const persist = vi.fn();
    const { result } = renderHook(() => useDebouncedMutation(persist, 1000));

    act(() => result.current.flush());
    expect(persist).not.toHaveBeenCalled();
  });

  it('clears the pending timer on unmount (no persist fires)', () => {
    const persist = vi.fn();
    const { result, unmount } = renderHook(() =>
      useDebouncedMutation(persist, 1000)
    );

    act(() => result.current.setValue('a'));
    unmount();
    act(() => vi.advanceTimersByTime(2000));
    expect(persist).not.toHaveBeenCalled();
  });
});
