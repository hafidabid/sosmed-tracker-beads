import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { useAuthMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
}));

vi.mock('./useAuth', () => ({
  useAuth: () => useAuthMock(),
}));

// Stub the auth screens so we exercise RequireAuth's branching/toggle without
// pulling in their full markup.
vi.mock('./LoginPage', () => ({
  LoginPage: ({ onSwitch }: { onSwitch: () => void }) => (
    <button onClick={onSwitch}>go-signup</button>
  ),
}));

vi.mock('./SignupPage', () => ({
  SignupPage: ({ onSwitch }: { onSwitch: () => void }) => (
    <button onClick={onSwitch}>go-login</button>
  ),
}));

import { RequireAuth } from './RequireAuth';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('RequireAuth', () => {
  it('shows the loading splash while the session resolves', () => {
    useAuthMock.mockReturnValue({ session: null, loading: true });
    render(
      <RequireAuth>
        <div>protected</div>
      </RequireAuth>
    );
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    expect(screen.queryByText('protected')).not.toBeInTheDocument();
  });

  it('renders children when a session exists', () => {
    useAuthMock.mockReturnValue({ session: { user: {} }, loading: false });
    render(
      <RequireAuth>
        <div>protected</div>
      </RequireAuth>
    );
    expect(screen.getByText('protected')).toBeInTheDocument();
  });

  it('shows login by default and toggles to signup and back', async () => {
    useAuthMock.mockReturnValue({ session: null, loading: false });
    render(
      <RequireAuth>
        <div>protected</div>
      </RequireAuth>
    );

    expect(screen.getByText('go-signup')).toBeInTheDocument();
    await userEvent.click(screen.getByText('go-signup'));
    expect(screen.getByText('go-login')).toBeInTheDocument();
    await userEvent.click(screen.getByText('go-login'));
    expect(screen.getByText('go-signup')).toBeInTheDocument();
  });
});
