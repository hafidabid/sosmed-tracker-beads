import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { usePlatforms, useFollowers, setTargetMutate, setMonthlyActualMutate } =
  vi.hoisted(() => ({
    usePlatforms: vi.fn(),
    useFollowers: vi.fn(),
    setTargetMutate: vi.fn(),
    setMonthlyActualMutate: vi.fn(),
  }));

vi.mock('@/features/data/hooks/usePlatforms', () => ({
  usePlatforms,
}));

vi.mock('@/features/data/hooks/useFollowers', () => ({
  useFollowers,
  useSetTarget: () => ({ mutate: setTargetMutate }),
  useSetMonthlyActual: () => ({ mutate: setMonthlyActualMutate }),
}));

import { FollowersTrackerTable } from './FollowersTrackerTable';

const PLATFORMS = [
  { id: 'p1', name: 'Instagram' },
  { id: 'p2', name: 'YouTube' },
];

beforeEach(() => {
  vi.clearAllMocks();
  usePlatforms.mockReturnValue({ data: PLATFORMS });
  useFollowers.mockReturnValue({
    targets: [{ platform_id: 'p1', target: 5000 }],
    tracking: [{ platform_id: 'p1', month: 'January', actual_followers: 1200 }],
    isLoading: false,
  });
});

describe('FollowersTrackerTable', () => {
  it('renders a row per platform with a target + 12 month inputs', () => {
    render(<FollowersTrackerTable year="2026" />);

    for (const p of PLATFORMS) {
      const row = screen.getByText(p.name).closest('tr')!;
      // 1 target input + 12 month inputs = 13 number inputs per row.
      const inputs = within(row).getAllByRole('spinbutton');
      expect(inputs).toHaveLength(13);
    }
  });

  it('passes useFollowers the numeric year', () => {
    render(<FollowersTrackerTable year="2027" />);
    expect(useFollowers).toHaveBeenCalledWith(2027);
  });

  it('seeds inputs from the targets and tracking data', () => {
    render(<FollowersTrackerTable year="2026" />);
    expect(screen.getByLabelText('Target for Instagram')).toHaveValue(5000);
    expect(screen.getByLabelText('January actual for Instagram')).toHaveValue(
      1200
    );
    // Missing data defaults to 0.
    expect(screen.getByLabelText('Target for YouTube')).toHaveValue(0);
  });

  it('editing the target input persists via setTarget with the right args', async () => {
    render(<FollowersTrackerTable year="2026" />);
    const input = screen.getByLabelText('Target for Instagram');
    await userEvent.clear(input);
    await userEvent.type(input, '8000');
    await userEvent.tab(); // blur

    expect(setTargetMutate).toHaveBeenCalledWith({
      platformId: 'p1',
      year: 2026,
      target: 8000,
    });
  });

  it('editing a month input persists via setMonthlyActual with the right args', async () => {
    render(<FollowersTrackerTable year="2026" />);
    const input = screen.getByLabelText('February actual for YouTube');
    await userEvent.clear(input);
    await userEvent.type(input, '350');
    await userEvent.tab(); // blur

    expect(setMonthlyActualMutate).toHaveBeenCalledWith({
      platformId: 'p2',
      year: 2026,
      month: 'February',
      actual: 350,
    });
  });
});
