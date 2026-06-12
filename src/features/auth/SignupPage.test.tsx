import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { signUp, showToast } = vi.hoisted(() => ({
  signUp: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock('./useAuth', () => ({
  useAuth: () => ({ signUp }),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

import { SignupPage } from './SignupPage';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('SignupPage', () => {
  it('typing email/password and submitting calls signUp and shows success', async () => {
    signUp.mockResolvedValue({ error: null });
    render(<SignupPage onSwitch={() => {}} />);

    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret1');
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account' })
    );

    expect(signUp).toHaveBeenCalledWith('a@b.com', 'secret1');
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Account created. You can sign in now.'
    );
    expect(showToast).toHaveBeenCalledWith(
      'Account created. You can sign in now.'
    );
  });

  it('renders an error message when signUp returns an error', async () => {
    signUp.mockResolvedValue({ error: new Error('Email taken') });
    render(<SignupPage onSwitch={() => {}} />);

    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret1');
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account' })
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Email taken');
    expect(showToast).toHaveBeenCalledWith('Email taken');
  });

  it('onSwitch fires when the sign-in link is clicked', async () => {
    const onSwitch = vi.fn();
    render(<SignupPage onSwitch={onSwitch} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(onSwitch).toHaveBeenCalledTimes(1);
  });
});
