/**
 * filterStore — shared UI filter state (Zustand v5). NOT server state.
 *
 * Drives the period/platform slicers across Dashboard, Planner, Calendar and
 * Kanban. `activeMetrics` toggles which metric series the charts show.
 *
 * Invariant (ported from the prototype): at least ONE metric is always active —
 * `toggleMetric` refuses to remove the last remaining metric.
 *
 * Defaults: year '2026', month 'Full Year', platform 'All',
 * activeMetrics ['engagement'].
 */
import { create } from 'zustand';

export interface FilterState {
  year: string;
  month: string;
  platform: string;
  activeMetrics: string[];
  setYear: (year: string) => void;
  setMonth: (month: string) => void;
  setPlatform: (platform: string) => void;
  /** Add the metric if absent; remove it if present — but never below one. */
  toggleMetric: (metric: string) => void;
}

export const useFilterStore = create<FilterState>((set) => ({
  year: '2026',
  month: 'Full Year',
  platform: 'All',
  activeMetrics: ['engagement'],
  setYear: (year) => set({ year }),
  setMonth: (month) => set({ month }),
  setPlatform: (platform) => set({ platform }),
  toggleMetric: (metric) =>
    set((state) => {
      if (state.activeMetrics.includes(metric)) {
        // Prototype invariant: keep at least one metric active.
        if (state.activeMetrics.length === 1) return state;
        return {
          activeMetrics: state.activeMetrics.filter((m) => m !== metric),
        };
      }
      return { activeMetrics: [...state.activeMetrics, metric] };
    }),
}));
