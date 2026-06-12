import * as React from 'react';
import { createPortal } from 'react-dom';
import { Activity } from 'lucide-react';

const AUTO_DISMISS_MS = 3500;

interface ToastContextValue {
  /** Show the top-center dark pill toast. Auto-dismisses after ~3.5s. */
  showToast: (msg: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

/**
 * Self-contained toast provider. Reproduces the prototype's top-center dark pill
 * (docs/prototype.html `Toast` ~131-138). No external toast library.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [message, setMessage] = React.useState('');
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = React.useCallback((msg: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setMessage(msg);
    timerRef.current = setTimeout(() => setMessage(''), AUTO_DISMISS_MS);
  }, []);

  React.useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  const value = React.useMemo<ToastContextValue>(
    () => ({ showToast }),
    [showToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {message &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] bg-[#1C1C1E] text-white px-6 py-3 rounded-full shadow-xl text-[13px] font-medium flex items-center gap-2 animate-in slide-in-from-top-4 fade-in duration-300"
          >
            <Activity size={16} /> {message}
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}

/** Access the toast trigger. Must be used under a <ToastProvider />. */
export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a <ToastProvider>');
  }
  return ctx;
}
