import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { signIn, showToast } = vi.hoisted(() => ({
  signIn: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock('./useAuth', () => ({
  useAuth: () => ({ signIn }),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

import { LoginPage } from './LoginPage';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('LoginPage', () => {
  it('typing email/password and submitting calls signIn', async () => {
    signIn.mockResolvedValue({ error: null });
    render(<LoginPage onSwitch={() => {}} />);

    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret1');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(signIn).toHaveBeenCalledWith('a@b.com', 'secret1');
  });

  it('renders an error message when signIn returns an error', async () => {
    signIn.mockResolvedValue({ error: new Error('Invalid credentials') });
    render(<LoginPage onSwitch={() => {}} />);

    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'bad');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid credentials'
    );
    expect(showToast).toHaveBeenCalledWith('Invalid credentials');
  });

  it('onSwitch fires when the create-one link is clicked', async () => {
    const onSwitch = vi.fn();
    render(<LoginPage onSwitch={onSwitch} />);
    await userEvent.click(screen.getByRole('button', { name: 'Create one' }));
    expect(onSwitch).toHaveBeenCalledTimes(1);
  });
});
