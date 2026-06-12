/**
 * useDebouncedMutation — the 1000ms debounced-write primitive (R9).
 *
 * Used by inline-editable surfaces (Planner cells) so typing updates the UI
 * instantly but only persists after the user pauses. Rapid `setValue` calls
 * collapse to a single `persist` with the LATEST value.
 *
 * Contract:
 *   const { value, setValue, flush } = useDebouncedMutation(persist, 1000)
 *   - `value`     : current local (optimistic) value.
 *   - `setValue`  : updates `value` immediately and (re)schedules persist after
 *                   `delayMs` of no further calls.
 *   - `flush()`   : persists the latest value NOW and cancels the pending timer.
 *
 * The timer is cleared on unmount. Designed to be tested with vi.useFakeTimers.
 */
import * as React from 'react';

export interface DebouncedMutation<T> {
  value: T;
  setValue: (next: T) => void;
  flush: () => void;
}

export function useDebouncedMutation<T>(
  persist: (value: T) => void | Promise<unknown>,
  delayMs = 1000
): DebouncedMutation<T> {
  // `value` is undefined until the first setValue; callers seed it via setValue.
  const [value, setLocalValue] = React.useState<T>(undefined as unknown as T);

  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  // Latest pending value to persist; kept in a ref so the timer/flush always
  // fire with the freshest value without re-creating the timer.
  const pendingRef = React.useRef<T>(value);
  const hasPendingRef = React.useRef(false);

  // Keep the latest persist fn in a ref so callbacks stay stable across renders.
  const persistRef = React.useRef(persist);
  persistRef.current = persist;

  const clearTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const setValue = React.useCallback(
    (next: T) => {
      setLocalValue(next);
      pendingRef.current = next;
      hasPendingRef.current = true;
      clearTimer();
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        hasPendingRef.current = false;
        void persistRef.current(pendingRef.current);
      }, delayMs);
    },
    [clearTimer, delayMs]
  );

  const flush = React.useCallback(() => {
    clearTimer();
    if (hasPendingRef.current) {
      hasPendingRef.current = false;
      void persistRef.current(pendingRef.current);
    }
  }, [clearTimer]);

  // Cancel any pending timer on unmount (does NOT auto-persist).
  React.useEffect(() => clearTimer, [clearTimer]);

  return { value, setValue, flush };
}
