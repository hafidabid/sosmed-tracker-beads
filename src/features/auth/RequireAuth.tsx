import * as React from 'react';
import { Activity } from 'lucide-react';

import { useAuth } from './useAuth';
import { LoginPage } from './LoginPage';
import { SignupPage } from './SignupPage';

/**
 * Route guard. While the initial session resolves, shows a splash. With a
 * session, renders children. Without one, renders the auth screen and owns the
 * login/signup toggle.
 */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const [mode, setMode] = React.useState<'login' | 'signup'>('login');

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-brand-system">
        <div className="flex flex-col items-center gap-3 text-brand">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#0B4A7B] to-[#00A9E0] text-white flex items-center justify-center shadow-sm animate-pulse">
            <Activity size={22} strokeWidth={2} />
          </div>
          <p className="text-sm font-medium text-ink-muted">Loading…</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return mode === 'login' ? (
      <LoginPage onSwitch={() => setMode('signup')} />
    ) : (
      <SignupPage onSwitch={() => setMode('login')} />
    );
  }

  return <>{children}</>;
}

export default RequireAuth;
