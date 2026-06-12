/**
 * Tests for `buildExportRows`: Engagement / Engagement Rate computation
 * (including the views=0 -> '0%' case) and platform_id -> name resolution.
 */
import { describe, it, expect } from 'vitest';
import type { Tables } from '@/lib/database.types';
import { buildExportRows } from './exportPlanner';

type PlannerPost = Tables<'planner_posts'>;

/** Minimal planner-post factory for export tests. */
function makePost(overrides: Partial<PlannerPost>): PlannerPost {
  return {
    id: 'id-1',
    workspace_id: 'ws-1',
    platform_id: 'p-ig',
    post_date: '2026-03-14',
    post_month: 'March',
    theme: 'Theme',
    reference_url: 'https://ex.com',
    notes: 'Caption',
    goal: 'Awareness',
    status: 'Planned',
    metric_views: 0,
    metric_likes: 0,
    metric_comments: 0,
    metric_reposts: 0,
    metric_saved: 0,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

const NAME_BY_ID: Record<string, string> = {
  'p-ig': 'Instagram',
  'p-x': 'X',
};

describe('buildExportRows', () => {
  it('computes Engagement and Engagement Rate and maps platform id -> name', () => {
    const post = makePost({
      platform_id: 'p-ig',
      metric_views: 200,
      metric_likes: 10,
      metric_reposts: 5,
      metric_comments: 3,
      metric_saved: 2,
    });

    const [row] = buildExportRows([post], NAME_BY_ID);

    expect(row.Platform).toBe('Instagram');
    expect(row.Engagement).toBe(20); // 10 + 5 + 3 + 2
    expect(row['Engagement Rate']).toBe('10.0%'); // 20 / 200 * 100
    expect(row.Impression).toBe(200);
  });

  it("returns '0%' engagement rate when views is 0", () => {
    const post = makePost({
      metric_views: 0,
      metric_likes: 5,
      metric_reposts: 0,
      metric_comments: 0,
      metric_saved: 0,
    });

    const [row] = buildExportRows([post], NAME_BY_ID);

    expect(row.Engagement).toBe(5);
    expect(row['Engagement Rate']).toBe('0%');
  });

  it('falls back to the raw platform_id when not in the name map', () => {
    const post = makePost({ platform_id: 'unknown-id' });
    const [row] = buildExportRows([post], NAME_BY_ID);
    expect(row.Platform).toBe('unknown-id');
  });
});
