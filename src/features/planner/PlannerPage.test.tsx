/**
 * PlannerPage tests — renders rows from a mocked usePlannerPosts filtered by the
 * filterStore, verifies computed Total Eng + Rate (incl. the views=0 → '0%'
 * case), add-row calls useAddPlannerPost, delete shows the confirm then calls
 * useDeletePlannerPost, and the year/month filter narrows the rows.
 *
 * Data hooks and the debounce-write are mocked; the real Zustand filterStore is
 * driven directly so the local filtering path is exercised.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Platform } from '@/features/data/queries/platforms';
import { useFilterStore } from '@/stores/filterStore';

const addMutate = vi.fn();
const deleteMutate = vi.fn();
const updateMutate = vi.fn();
const showToast = vi.fn();

let mockPosts: PlannerPost[] = [];
let mockPlatforms: Platform[] = [];

vi.mock('@/features/data/hooks/usePlannerPosts', () => ({
  usePlannerPosts: () => ({ data: mockPosts }),
  useAddPlannerPost: () => ({ mutate: addMutate }),
  useDeletePlannerPost: () => ({ mutate: deleteMutate }),
  useUpdatePlannerPost: () => ({ mutate: updateMutate }),
}));

vi.mock('@/features/data/hooks/usePlatforms', () => ({
  usePlatforms: () => ({ data: mockPlatforms }),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

import { PlannerPage } from './PlannerPage';

function makePost(overrides: Partial<PlannerPost>): PlannerPost {
  return {
    id: 'p',
    workspace_id: 'ws-1',
    platform_id: 'plat-1',
    post_date: '2026-03-10',
    post_month: 'March',
    theme: '',
    reference_url: null,
    notes: null,
    goal: 'Awareness',
    status: 'Planned',
    metric_views: 0,
    metric_likes: 0,
    metric_comments: 0,
    metric_reposts: 0,
    metric_saved: 0,
    created_at: '2026-03-01T00:00:00Z',
    ...overrides,
  };
}

const PLATFORMS: Platform[] = [
  { id: 'plat-1', workspace_id: 'ws-1', name: 'Instagram', created_at: '' },
  { id: 'plat-2', workspace_id: 'ws-1', name: 'LinkedIn', created_at: '' },
];

beforeEach(() => {
  addMutate.mockClear();
  deleteMutate.mockClear();
  updateMutate.mockClear();
  showToast.mockClear();
  mockPlatforms = PLATFORMS;
  // Reset the shared filter store to known defaults for each test.
  useFilterStore.setState({ year: '2026', month: 'Full Year' });
});

describe('PlannerPage', () => {
  it('renders one row per filtered post with computed Total Eng and Rate', () => {
    mockPosts = [
      makePost({
        id: 'a',
        post_date: '2026-03-10',
        post_month: 'March',
        metric_views: 100,
        metric_likes: 3,
        metric_reposts: 2,
        metric_comments: 4,
        metric_saved: 1,
      }),
    ];
    render(<PlannerPage />);

    const row = screen.getByLabelText('Date').closest('tr')!;
    // engagement = 3+2+4+1 = 10 ; rate = 10/100*100 = 10.0%
    expect(within(row).getByText('10')).toBeInTheDocument();
    expect(within(row).getByText('10.0%')).toBeInTheDocument();
  });

  it('shows "0%" rate when views is zero', () => {
    mockPosts = [
      makePost({
        id: 'a',
        metric_views: 0,
        metric_likes: 5,
      }),
    ];
    render(<PlannerPage />);

    const row = screen.getByLabelText('Date').closest('tr')!;
    expect(within(row).getByText('0%')).toBeInTheDocument();
  });

  it('renders the empty state when no posts match', () => {
    mockPosts = [];
    render(<PlannerPage />);
    expect(screen.getByText('No content found.')).toBeInTheDocument();
    expect(screen.getByText('0 entries')).toBeInTheDocument();
  });

  it('narrows rows by the year/month filter from the store', () => {
    mockPosts = [
      makePost({ id: 'mar', post_date: '2026-03-10', post_month: 'March' }),
      makePost({ id: 'apr', post_date: '2026-04-10', post_month: 'April' }),
      makePost({ id: 'old', post_date: '2025-03-10', post_month: 'March' }),
    ];

    const { rerender } = render(<PlannerPage />);
    // Full Year 2026 → both 2026 rows, not the 2025 one.
    expect(screen.getByText('2 entries')).toBeInTheDocument();

    useFilterStore.setState({ month: 'March' });
    rerender(<PlannerPage />);
    expect(screen.getByText('1 entries')).toBeInTheDocument();

    useFilterStore.setState({ year: '2025', month: 'Full Year' });
    rerender(<PlannerPage />);
    expect(screen.getByText('1 entries')).toBeInTheDocument();
  });

  it('add row calls useAddPlannerPost with sane defaults', async () => {
    const user = userEvent.setup();
    mockPosts = [];
    useFilterStore.setState({ year: '2026', month: 'May' });
    render(<PlannerPage />);

    await user.click(screen.getByRole('button', { name: 'Add Row' }));

    expect(addMutate).toHaveBeenCalledTimes(1);
    const arg = addMutate.mock.calls[0][0];
    expect(arg.platform_id).toBe('plat-1');
    expect(arg.post_date).toBe('2026-05-01');
    expect(arg.status).toBe('Planned');
    expect(arg.goal).toBe('Awareness');
    expect(arg.metric_views).toBe(0);
  });

  it('add row warns (toast) and does not mutate when there are no platforms', async () => {
    const user = userEvent.setup();
    mockPosts = [];
    mockPlatforms = [];
    render(<PlannerPage />);

    await user.click(screen.getByRole('button', { name: 'Add Row' }));

    expect(addMutate).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalled();
  });

  it('delete shows the confirm dialog then calls useDeletePlannerPost', async () => {
    const user = userEvent.setup();
    mockPosts = [makePost({ id: 'a' })];
    render(<PlannerPage />);

    // Confirm not visible until the trash button is clicked.
    expect(screen.queryByText('Delete Row')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete row' }));
    expect(screen.getByText('Delete Row')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(deleteMutate).toHaveBeenCalledWith('a');
    expect(showToast).toHaveBeenCalledWith('Row deleted');
  });

  it('cancelling the delete dialog does not delete', async () => {
    const user = userEvent.setup();
    mockPosts = [makePost({ id: 'a' })];
    render(<PlannerPage />);

    await user.click(screen.getByRole('button', { name: 'Delete row' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(deleteMutate).not.toHaveBeenCalled();
    expect(screen.queryByText('Delete Row')).not.toBeInTheDocument();
  });

  it('exposes the U9 toolbar slot for Excel buttons', () => {
    mockPosts = [];
    const { container } = render(<PlannerPage />);
    expect(container.querySelector('[data-toolbar]')).toBeTruthy();
  });
});
