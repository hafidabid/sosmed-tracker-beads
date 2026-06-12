import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, renderHook } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { getSession, onAuthStateChange, signInWithPassword, signUp, signOut } =
  vi.hoisted(() => ({
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
  }));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession,
      onAuthStateChange,
      signInWithPassword,
      signUp,
      signOut,
    },
  },
}));

import { AuthProvider } from './AuthProvider';
import { useAuth } from './useAuth';

const unsubscribe = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe } },
  });
  signInWithPassword.mockResolvedValue({ error: null });
  signUp.mockResolvedValue({ error: null });
  signOut.mockResolvedValue({ error: null });
});

function Probe() {
  const { user, loading, signIn } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="email">{user?.email ?? 'none'}</span>
      <button type="button" onClick={() => signIn('a@b.com', 'pw')}>
        go
      </button>
    </div>
  );
}

describe('AuthProvider', () => {
  it('exposes the session after a mocked getSession', async () => {
    getSession.mockResolvedValue({
      data: { session: { user: { id: 'u1', email: 'a@b.com' } } },
    });

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );

    await waitFor(() =>
      expect(screen.getByTestId('email')).toHaveTextContent('a@b.com')
    );
    expect(screen.getByTestId('loading')).toHaveTextContent('false');
  });

  it('clears loading and shows no user when session is null', async () => {
    getSession.mockResolvedValue({ data: { session: null } });

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );

    await waitFor(() =>
      expect(screen.getByTestId('loading')).toHaveTextContent('false')
    );
    expect(screen.getByTestId('email')).toHaveTextContent('none');
  });

  it('signIn calls supabase.auth.signInWithPassword', async () => {
    getSession.mockResolvedValue({ data: { session: null } });

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );
    await waitFor(() =>
      expect(screen.getByTestId('loading')).toHaveTextContent('false')
    );

    await userEvent.click(screen.getByRole('button', { name: 'go' }));
    expect(signInWithPassword).toHaveBeenCalledWith({
      email: 'a@b.com',
      password: 'pw',
    });
  });

  it('useAuth throws when used outside the provider', () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      /must be used within an <AuthProvider>/
    );
  });
});
