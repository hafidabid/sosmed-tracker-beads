/**
 * CalendarPage tests — period-driven month grids (Full Year → 12, specific →
 * one), plus adding a post from a day's "+" through the AddContentModal.
 *
 * Data hooks and toast are mocked; the real Zustand filterStore drives period.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Platform } from '@/features/data/queries/platforms';
import { useFilterStore } from '@/stores/filterStore';

vi.mock('@/lib/supabase', () => ({ supabase: {} }));

let mockPosts: PlannerPost[] = [];
let mockPlatforms: Platform[] = [];
const addMutate = vi.fn();

vi.mock('@/features/data/hooks/usePlannerPosts', () => ({
  usePlannerPosts: () => ({ data: mockPosts }),
  useAddPlannerPost: () => ({ mutateAsync: addMutate }),
}));

vi.mock('@/features/data/hooks/usePlatforms', () => ({
  usePlatforms: () => ({ data: mockPlatforms }),
}));

const showToast = vi.fn();
vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

import { CalendarPage } from './CalendarPage';

const PLATFORMS: Platform[] = [
  { id: 'p1', workspace_id: 'w1', name: 'Instagram', created_at: '' },
];

beforeEach(() => {
  vi.clearAllMocks();
  mockPosts = [];
  mockPlatforms = PLATFORMS;
  useFilterStore.setState({ year: '2026', month: 'Full Year' });
});

describe('CalendarPage', () => {
  it('renders 12 month grids for Full Year', () => {
    render(<CalendarPage />);
    // Each MonthGrid emits a "<Month> <Year>" heading.
    for (const m of ['January', 'June', 'December']) {
      expect(
        screen.getByRole('heading', { name: `${m} 2026` })
      ).toBeInTheDocument();
    }
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(12);
  });

  it('renders a single grid for a specific month', () => {
    useFilterStore.setState({ month: 'March' });
    render(<CalendarPage />);
    const headings = screen.getAllByRole('heading', { level: 3 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('March 2026');
  });

  it('only shows posts for the selected year in the grids', () => {
    useFilterStore.setState({ month: 'March' });
    mockPosts = [
      {
        id: 'a',
        workspace_id: 'w1',
        platform_id: 'p1',
        post_date: '2026-03-10',
        post_month: 'March',
        theme: 'This year post',
        reference_url: null,
        notes: null,
        goal: 'Awareness',
        status: 'Planned',
        metric_views: 0,
        metric_likes: 0,
        metric_comments: 0,
        metric_reposts: 0,
        metric_saved: 0,
        created_at: '',
      },
      {
        id: 'b',
        workspace_id: 'w1',
        platform_id: 'p1',
        post_date: '2025-03-10',
        post_month: 'March',
        theme: 'Last year post',
        reference_url: null,
        notes: null,
        goal: 'Awareness',
        status: 'Planned',
        metric_views: 0,
        metric_likes: 0,
        metric_comments: 0,
        metric_reposts: 0,
        metric_saved: 0,
        created_at: '',
      },
    ];
    render(<CalendarPage />);
    expect(screen.getByText('This year post')).toBeInTheDocument();
    expect(screen.queryByText('Last year post')).not.toBeInTheDocument();
  });

  it('adding from a day calls useAddPlannerPost with the clicked date', async () => {
    addMutate.mockResolvedValue({});
    useFilterStore.setState({ month: 'March' });
    render(<CalendarPage />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Add content on 2026-03-12' })
    );

    // Modal opens with the date pre-filled; fill theme and submit.
    const theme = await screen.findByLabelText('Theme');
    await userEvent.type(theme, 'New plan');
    await userEvent.click(
      screen.getByRole('button', { name: 'Add Content' })
    );

    expect(addMutate).toHaveBeenCalledTimes(1);
    const arg = addMutate.mock.calls[0][0];
    expect(arg).toMatchObject({
      platform_id: 'p1',
      post_date: '2026-03-12',
      theme: 'New plan',
      status: 'Planned',
    });
    expect(showToast).toHaveBeenCalledWith('Content added to Calendar');
  });
});
