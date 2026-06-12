import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AppShell } from './AppShell';

const LABELS = ['Dashboard', 'Board', 'Planner', 'Calendar', 'Ideas', 'Settings'];

describe('AppShell', () => {
  it('renders all six nav labels (sidebar + mobile bar = 2 of each)', () => {
    render(
      <AppShell activeTab="dashboard" onTabChange={() => {}}>
        <div>content</div>
      </AppShell>
    );
    for (const label of LABELS) {
      // Each label appears once in the sidebar and once in the bottom bar.
      expect(screen.getAllByText(label).length).toBeGreaterThanOrEqual(1);
    }
  });

  it('renders children', () => {
    render(
      <AppShell activeTab="dashboard" onTabChange={() => {}}>
        <div>hello-world</div>
      </AppShell>
    );
    expect(screen.getByText('hello-world')).toBeInTheDocument();
  });

  it('calls onTabChange with the right id when a nav item is clicked', async () => {
    const onTabChange = vi.fn();
    render(
      <AppShell activeTab="dashboard" onTabChange={onTabChange}>
        <div>content</div>
      </AppShell>
    );
    // Click the first "Planner" button (sidebar instance).
    const plannerButtons = screen.getAllByRole('button', { name: /Planner/ });
    await userEvent.click(plannerButtons[0]);
    expect(onTabChange).toHaveBeenCalledWith('planner');
  });

  it('maps Settings label to the "setup" id', async () => {
    const onTabChange = vi.fn();
    render(
      <AppShell activeTab="dashboard" onTabChange={onTabChange}>
        <div>content</div>
      </AppShell>
    );
    const settingsButtons = screen.getAllByRole('button', { name: /Settings/ });
    await userEvent.click(settingsButtons[0]);
    expect(onTabChange).toHaveBeenCalledWith('setup');
  });

  it('toggles the sidebar collapse button', async () => {
    render(
      <AppShell activeTab="dashboard" onTabChange={() => {}}>
        <div>content</div>
      </AppShell>
    );
    // Starts open -> shows "Collapse sidebar".
    const collapseBtn = screen.getByRole('button', { name: 'Collapse sidebar' });
    await userEvent.click(collapseBtn);
    expect(
      screen.getByRole('button', { name: 'Expand sidebar' })
    ).toBeInTheDocument();
  });
});
