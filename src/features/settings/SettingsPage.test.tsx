import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const {
  usePlatforms,
  useFollowers,
  addPlatformMutate,
  deletePlatformMutate,
  showToast,
} = vi.hoisted(() => ({
  usePlatforms: vi.fn(),
  useFollowers: vi.fn(),
  addPlatformMutate: vi.fn(),
  deletePlatformMutate: vi.fn(),
  showToast: vi.fn(),
}));

vi.mock('@/features/data/hooks/usePlatforms', () => ({
  usePlatforms,
  useAddPlatform: () => ({ mutate: addPlatformMutate }),
  useDeletePlatform: () => ({ mutate: deletePlatformMutate }),
}));

vi.mock('@/features/data/hooks/useFollowers', () => ({
  useFollowers,
  useSetTarget: () => ({ mutate: vi.fn() }),
  useSetMonthlyActual: () => ({ mutate: vi.fn() }),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

import { SettingsPage } from './SettingsPage';

const PLATFORMS = [
  { id: 'p1', name: 'Instagram' },
  { id: 'p2', name: 'YouTube' },
];

beforeEach(() => {
  vi.clearAllMocks();
  usePlatforms.mockReturnValue({ data: PLATFORMS });
  useFollowers.mockReturnValue({ targets: [], tracking: [], isLoading: false });
});

describe('SettingsPage', () => {
  it('renders the platforms section and the followers tracker section', () => {
    render(<SettingsPage />);

    expect(screen.getByText('Platforms & Channels')).toBeInTheDocument();
    expect(screen.getByText('Followers Tracker 2026')).toBeInTheDocument();
    // Platform names appear in both the list and the tracker rows.
    expect(screen.getAllByText('Instagram').length).toBeGreaterThan(0);
    expect(screen.getAllByText('YouTube').length).toBeGreaterThan(0);
  });

  it('defaults the tracker year to 2026 and updates when changed', async () => {
    render(<SettingsPage />);
    expect(useFollowers).toHaveBeenCalledWith(2026);

    await userEvent.selectOptions(
      screen.getByLabelText('Tracker year'),
      '2028'
    );

    expect(screen.getByText('Followers Tracker 2028')).toBeInTheDocument();
    expect(useFollowers).toHaveBeenLastCalledWith(2028);
  });

  it('adds a platform via the inline form, ignoring duplicates and blanks', async () => {
    render(<SettingsPage />);
    const input = screen.getByLabelText('New platform name');

    // Blank — ignored.
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(addPlatformMutate).not.toHaveBeenCalled();

    // Duplicate (case-insensitive) — ignored.
    await userEvent.type(input, 'instagram');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(addPlatformMutate).not.toHaveBeenCalled();

    // New name — added.
    await userEvent.clear(input);
    await userEvent.type(input, 'TikTok');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(addPlatformMutate).toHaveBeenCalledWith(
      'TikTok',
      expect.any(Object)
    );
  });

  it('deleting a platform shows the cascade warning and confirming calls delete', async () => {
    render(<SettingsPage />);

    await userEvent.click(screen.getByLabelText('Delete Instagram'));

    // SEVERE cascade warning must be shown.
    expect(
      screen.getByText(
        'Deleting this platform will also delete ALL ideas and planner posts associated with it. This cannot be undone.'
      )
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(deletePlatformMutate).toHaveBeenCalledWith(
      'p1',
      expect.any(Object)
    );
  });

  it('cancelling the delete dialog does not call delete', async () => {
    render(<SettingsPage />);

    await userEvent.click(screen.getByLabelText('Delete YouTube'));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(deletePlatformMutate).not.toHaveBeenCalled();
  });
});
