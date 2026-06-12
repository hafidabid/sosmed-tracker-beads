import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Platform } from '@/features/data/queries/platforms';
import { MonthGrid, buildMonthDays } from './MonthGrid';

const platforms: Platform[] = [
  { id: 'p1', workspace_id: 'w1', name: 'Instagram', created_at: '' },
];

function makePost(overrides: Partial<PlannerPost> = {}): PlannerPost {
  return {
    id: 'pp1',
    workspace_id: 'w1',
    platform_id: 'p1',
    post_date: '2025-01-15',
    post_month: 'January',
    theme: 'Launch teaser',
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
    ...overrides,
  };
}

describe('buildMonthDays', () => {
  it('returns correct day count + padding for a month starting on Wednesday', () => {
    // January 2025 starts on a Wednesday (getDay() === 3) and has 31 days.
    const { days, padding } = buildMonthDays(2025, 0);

    expect(padding).toBe(3);
    expect(days).toHaveLength(31);
    expect(days[0]).toEqual({ day: 1, dateStr: '2025-01-01' });
    expect(days[30]).toEqual({ day: 31, dateStr: '2025-01-31' });
  });

  it('zero-pads month and day in the date string', () => {
    const { days } = buildMonthDays(2025, 2); // March
    expect(days[3].dateStr).toBe('2025-03-04');
  });

  it('handles a leap-year February (29 days)', () => {
    const { days } = buildMonthDays(2024, 1);
    expect(days).toHaveLength(29);
  });
});

describe('MonthGrid', () => {
  it('renders a chip for a post on its exact date', () => {
    render(
      <MonthGrid
        year={2025}
        month="January"
        posts={[makePost()]}
        platforms={platforms}
        onAddDay={vi.fn()}
      />
    );

    expect(screen.getByText('Launch teaser')).toBeInTheDocument();
    // platform name resolved from the id, abbreviated to two chars in the chip.
    expect(screen.getByText('In')).toBeInTheDocument();
  });

  it('does not render a post that belongs to a different day', () => {
    render(
      <MonthGrid
        year={2025}
        month="January"
        posts={[makePost({ post_date: '2025-02-10' })]}
        platforms={platforms}
        onAddDay={vi.fn()}
      />
    );
    expect(screen.queryByText('Launch teaser')).not.toBeInTheDocument();
  });

  it('clicking a day add button calls onAddDay with that YYYY-MM-DD', async () => {
    const onAddDay = vi.fn();
    render(
      <MonthGrid
        year={2025}
        month="January"
        posts={[]}
        platforms={platforms}
        onAddDay={onAddDay}
      />
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Add content on 2025-01-15' })
    );

    expect(onAddDay).toHaveBeenCalledWith('2025-01-15');
  });
});
