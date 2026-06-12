import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import { useFilterStore } from '@/stores/filterStore';

const { usePlannerPosts, usePlatforms, useFollowers } = vi.hoisted(() => ({
  usePlannerPosts: vi.fn(),
  usePlatforms: vi.fn(),
  useFollowers: vi.fn(),
}));

vi.mock('@/features/data/hooks/usePlannerPosts', () => ({ usePlannerPosts }));
vi.mock('@/features/data/hooks/usePlatforms', () => ({ usePlatforms }));
vi.mock('@/features/data/hooks/useFollowers', () => ({ useFollowers }));

import { DashboardPage } from './DashboardPage';

const PLATFORMS = [
  { id: 'ig', name: 'Instagram' },
  { id: 'yt', name: 'YouTube' },
];

function makePost(over: Partial<PlannerPost>): PlannerPost {
  return {
    id: over.id ?? Math.random().toString(36).slice(2),
    workspace_id: 'ws',
    platform_id: 'ig',
    post_date: '2026-03-10',
    post_month: 'March',
    theme: 'Theme',
    reference_url: null,
    notes: null,
    goal: 'Awareness',
    status: 'Publish',
    metric_views: 0,
    metric_likes: 0,
    metric_comments: 0,
    metric_reposts: 0,
    metric_saved: 0,
    created_at: '2026-03-10T00:00:00Z',
    ...over,
  };
}

const POSTS: PlannerPost[] = [
  // Instagram March: views 10000, eng = 1000+200+100+200 = 1500
  makePost({
    platform_id: 'ig',
    post_month: 'March',
    post_date: '2026-03-10',
    metric_views: 10000,
    metric_likes: 1000,
    metric_reposts: 200,
    metric_comments: 100,
    metric_saved: 200,
  }),
  // YouTube March: views 5000, eng = 4000+0+0+0 = 4000
  makePost({
    platform_id: 'yt',
    post_month: 'March',
    post_date: '2026-03-12',
    metric_views: 5000,
    metric_likes: 4000,
  }),
  // Non-publish — must be ignored everywhere.
  makePost({
    platform_id: 'ig',
    post_month: 'March',
    status: 'Planned',
    metric_views: 99999,
    metric_likes: 99999,
  }),
];

beforeEach(() => {
  vi.clearAllMocks();
  usePlannerPosts.mockReturnValue({ data: POSTS });
  usePlatforms.mockReturnValue({ data: PLATFORMS });
  useFollowers.mockReturnValue({ targets: [], tracking: [], isLoading: false });
  // Reset shared filter store to defaults before each test.
  useFilterStore.setState({
    year: '2026',
    month: 'Full Year',
    platform: 'All',
    activeMetrics: ['engagement'],
  });
});

describe('DashboardPage', () => {
  it('renders KPI values aggregated from the publish posts (ignoring non-publish)', () => {
    render(<DashboardPage />);

    expect(
      screen.getByRole('heading', { name: 'Dashboard', level: 1 })
    ).toBeInTheDocument();

    // Total engagement = 1500 + 4000 = 5500 -> formatNum -> "5.5K"
    // (value may also appear as a trend-chart point label, so allow multiple).
    expect(screen.getAllByText('5.5K').length).toBeGreaterThan(0);
    // Impressions = 10000 + 5000 = 15000 -> "15.0K"
    expect(screen.getByText('15.0K')).toBeInTheDocument();
    // Engagement rate = 5500 / 15000 * 100 = 36.7%
    expect(screen.getByText('36.7%')).toBeInTheDocument();
  });

  it('shows publish-post counts in the slicer badges', () => {
    render(<DashboardPage />);
    // 2 publish posts total (the Planned one is excluded).
    expect(screen.getByText('2 posts')).toBeInTheDocument(); // All
    // Each platform has 1.
    expect(screen.getAllByText('1 posts').length).toBe(2);
  });

  it('the platform slicer filters the visualizations', async () => {
    render(<DashboardPage />);
    // Baseline aggregate engagement is 5.5K (value may also appear in the trend chart).
    expect(screen.getAllByText('5.5K').length).toBeGreaterThan(0);

    // Slice to YouTube -> engagement becomes 4000 -> "4.0K".
    await userEvent.click(screen.getByRole('button', { name: /YouTube/ }));

    expect(screen.getAllByText('4.0K').length).toBeGreaterThan(0);
    // Impressions now just YouTube's 5000 -> "5.0K".
    expect(screen.getAllByText('5.0K').length).toBeGreaterThan(0);
    // The combined 15.0K impressions figure is gone after slicing.
    expect(screen.queryByText('15.0K')).not.toBeInTheDocument();
  });

  it('hides growth badges for Full Year (aggregate) and shows them for a single month', async () => {
    render(<DashboardPage />);

    // Aggregate -> no MoM badges.
    expect(screen.queryByText(/vs last month/)).not.toBeInTheDocument();
    expect(screen.queryByText('No change')).not.toBeInTheDocument();

    // Switch period to March (a single month).
    await userEvent.selectOptions(screen.getByLabelText('Period'), 'March');

    // March has data, February has none -> engagement grew from 0 -> +100%.
    // GrowthBadge renders "+100.0% vs last month".
    expect(screen.getAllByText(/vs last month/).length).toBeGreaterThan(0);
  });
});
