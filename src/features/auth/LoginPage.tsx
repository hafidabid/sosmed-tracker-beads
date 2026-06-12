import * as React from 'react';
import { Activity } from 'lucide-react';

import { useToast } from '@/components/ui/toast';
import { useAuth } from './useAuth';

export interface LoginPageProps {
  /** Switch to the signup view. */
  onSwitch: () => void;
}

/**
 * Branded email/password login. Reproduces the prototype's rounded white card
 * on the brand-system background. Submits via `useAuth().signIn` and surfaces
 * errors inline plus a toast.
 */
export function LoginPage({ onSwitch }: LoginPageProps) {
  const { signIn } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const { error: signInError } = await signIn(email, password);
    setSubmitting(false);
    if (signInError) {
      setError(signInError.message);
      showToast(signInError.message);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-brand-system p-4">
      <div className="w-full max-w-sm bg-white rounded-[24px] p-8 shadow-2xl">
        <div className="flex flex-col items-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#0B4A7B] to-[#00A9E0] text-white flex items-center justify-center shadow-sm mb-3">
            <Activity size={24} strokeWidth={2.5} />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-brand uppercase">
            Nicslab
          </h1>
          <p className="text-ink-muted text-[11px] font-medium tracking-[0.2em] uppercase mt-1">
            Social Media Tracker
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="text-[13px] font-semibold text-[#1C1C1E]"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 bg-brand-system border border-[#E5E5EA] rounded-xl text-[14px] font-medium text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition"
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="text-[13px] font-semibold text-[#1C1C1E]"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2.5 bg-brand-system border border-[#E5E5EA] rounded-xl text-[14px] font-medium text-[#1C1C1E] focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand transition"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p role="alert" className="text-[13px] font-medium text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-5 py-2.5 bg-brand hover:bg-brand-hover text-white rounded-xl text-[14px] font-semibold transition-colors disabled:opacity-60"
          >
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-[13px] font-medium text-ink-muted mt-6">
          No account?{' '}
          <button
            type="button"
            onClick={onSwitch}
            className="text-brand font-semibold hover:underline"
          >
            Create one
          </button>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
