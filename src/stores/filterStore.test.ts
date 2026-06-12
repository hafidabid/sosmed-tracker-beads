/**
 * Offline unit tests for the Zustand filter store.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { useFilterStore } from './filterStore';

// Snapshot the pristine defaults so each test starts clean.
const DEFAULTS = useFilterStore.getState();

beforeEach(() => {
  useFilterStore.setState(
    {
      year: DEFAULTS.year,
      month: DEFAULTS.month,
      platform: DEFAULTS.platform,
      activeMetrics: ['engagement'],
    },
    false
  );
});

describe('filterStore', () => {
  it('has the documented defaults', () => {
    const s = useFilterStore.getState();
    expect(s.year).toBe('2026');
    expect(s.month).toBe('Full Year');
    expect(s.platform).toBe('All');
    expect(s.activeMetrics).toEqual(['engagement']);
  });

  it('setYear / setMonth / setPlatform update their slice', () => {
    useFilterStore.getState().setYear('2027');
    useFilterStore.getState().setMonth('March');
    useFilterStore.getState().setPlatform('Instagram');
    const s = useFilterStore.getState();
    expect(s.year).toBe('2027');
    expect(s.month).toBe('March');
    expect(s.platform).toBe('Instagram');
  });

  it('toggleMetric adds a metric when absent', () => {
    useFilterStore.getState().toggleMetric('views');
    expect(useFilterStore.getState().activeMetrics).toEqual([
      'engagement',
      'views',
    ]);
  });

  it('toggleMetric removes a metric when present (and others remain)', () => {
    useFilterStore.getState().toggleMetric('views');
    useFilterStore.getState().toggleMetric('engagement');
    expect(useFilterStore.getState().activeMetrics).toEqual(['views']);
  });

  it('cannot remove the last active metric (prototype invariant)', () => {
    expect(useFilterStore.getState().activeMetrics).toEqual(['engagement']);
    useFilterStore.getState().toggleMetric('engagement');
    expect(useFilterStore.getState().activeMetrics).toEqual(['engagement']);
  });
});
