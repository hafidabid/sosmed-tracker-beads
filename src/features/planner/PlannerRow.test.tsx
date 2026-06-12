/**
 * Offline unit tests for PlannerRow. Mocks usePlannerRow so we can exercise
 * every inline cell handler (setField/flush/onDelete) without the data layer.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { setField, flush } = vi.hoisted(() => ({
  setField: vi.fn(),
  flush: vi.fn(),
}));

vi.mock('./usePlannerRow', () => ({
  usePlannerRow: () => ({
    row: {
      id: 'po1',
      post_date: '2026-03-14',
      platform_id: 'p1',
      theme: 'Theme',
      reference_url: 'http://x',
      notes: 'caption',
      goal: 'Awareness',
      status: 'Planned',
      metric_views: 1,
      metric_likes: 2,
      metric_comments: 3,
      metric_reposts: 4,
      metric_saved: 5,
    },
    day: 'SAT',
    engagement: 14,
    engagementRate: '1.4%',
    setField,
    flush,
  }),
}));

import { PlannerRow } from './PlannerRow';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Platform } from '@/features/data/queries/platforms';

const post = { id: 'po1' } as PlannerPost;
const platforms = [{ id: 'p1', name: 'Instagram' }] as Platform[];

beforeEach(() => {
  vi.clearAllMocks();
});

function renderRow(onDelete = vi.fn()) {
  render(
    <table>
      <tbody>
        <PlannerRow post={post} platforms={platforms} onDelete={onDelete} />
      </tbody>
    </table>
  );
  return onDelete;
}

describe('PlannerRow', () => {
  it('renders derived day and computed columns', () => {
    renderRow();
    expect(screen.getByText('SAT')).toBeInTheDocument();
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(screen.getByText('1.4%')).toBeInTheDocument();
  });

  it('editing the date calls setField and flush on blur', async () => {
    renderRow();
    const date = screen.getByLabelText('Date');
    await userEvent.clear(date);
    await userEvent.type(date, '2026-04-01');
    date.blur();
    expect(setField).toHaveBeenCalledWith('post_date', expect.any(String));
    expect(flush).toHaveBeenCalled();
  });

  it('changing the platform select calls setField', async () => {
    renderRow();
    await userEvent.selectOptions(screen.getByLabelText('Platform'), 'p1');
    expect(setField).toHaveBeenCalledWith('platform_id', 'p1');
  });

  it('editing text cells calls setField for theme, references and caption', async () => {
    renderRow();
    await userEvent.type(screen.getByLabelText('Content Theme'), 'X');
    await userEvent.type(screen.getByLabelText('References'), 'X');
    await userEvent.type(screen.getByLabelText('Caption'), 'X');
    expect(setField).toHaveBeenCalledWith('theme', expect.any(String));
    expect(setField).toHaveBeenCalledWith('reference_url', expect.any(String));
    expect(setField).toHaveBeenCalledWith('notes', expect.any(String));
  });

  it('changing goal and status selects calls setField', async () => {
    renderRow();
    await userEvent.selectOptions(screen.getByLabelText('Goal'), 'Awareness');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Planned');
    expect(setField).toHaveBeenCalledWith('goal', 'Awareness');
    expect(setField).toHaveBeenCalledWith('status', 'Planned');
  });

  it('editing every metric cell calls setField', async () => {
    renderRow();
    for (const label of ['Impressions', 'Likes', 'Comments', 'Reposts', 'Saved']) {
      await userEvent.type(screen.getByLabelText(label), '9');
    }
    expect(setField).toHaveBeenCalledWith('metric_views', expect.any(String));
    expect(setField).toHaveBeenCalledWith('metric_likes', expect.any(String));
    expect(setField).toHaveBeenCalledWith('metric_comments', expect.any(String));
    expect(setField).toHaveBeenCalledWith('metric_reposts', expect.any(String));
    expect(setField).toHaveBeenCalledWith('metric_saved', expect.any(String));
  });

  it('clicking delete calls onDelete with the row id', async () => {
    const onDelete = renderRow();
    await userEvent.click(screen.getByLabelText('Delete row'));
    expect(onDelete).toHaveBeenCalledWith('po1');
  });
});
