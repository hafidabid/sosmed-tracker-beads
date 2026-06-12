import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { ConfirmDialog } from './ConfirmDialog';

describe('ConfirmDialog', () => {
  it('renders title and message when open', () => {
    render(
      <ConfirmDialog
        isOpen
        title="Delete platform?"
        message="This cascades to all posts."
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByText('Delete platform?')).toBeInTheDocument();
    expect(
      screen.getByText('This cascades to all posts.')
    ).toBeInTheDocument();
  });

  it('is not in the DOM when closed', () => {
    render(
      <ConfirmDialog
        isOpen={false}
        title="Delete platform?"
        message="hidden"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.queryByText('Delete platform?')).not.toBeInTheDocument();
  });

  it('uses default English labels Cancel / Delete', () => {
    render(
      <ConfirmDialog
        isOpen
        title="t"
        message="m"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
  });

  it('fires onConfirm when confirm is clicked', async () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        isOpen
        title="t"
        message="m"
        onConfirm={onConfirm}
        onCancel={() => {}}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('fires onCancel when cancel is clicked', async () => {
    const onCancel = vi.fn();
    render(
      <ConfirmDialog
        isOpen
        title="t"
        message="m"
        onConfirm={() => {}}
        onCancel={onCancel}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('honors custom labels', () => {
    render(
      <ConfirmDialog
        isOpen
        title="t"
        message="m"
        confirmLabel="Remove"
        cancelLabel="Keep"
        onConfirm={() => {}}
        onCancel={() => {}}
      />
    );
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep' })).toBeInTheDocument();
  });
});
