import * as React from 'react';

import { IdeasPage } from '@/features/ideas/IdeasPage';
import { PlannerPage } from '@/features/planner/PlannerPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

/**
 * Tab-id → panel component map. This is the single integration seam: when a
 * feature module lands, the orchestrator replaces that tab's `ComingSoon` entry
 * with the real page in ONE line below. Keys must match AppShell nav ids
 * (see src/components/AppShell.tsx): dashboard, kanban, planner, calendar,
 * ideas, setup.
 */

/** Placeholder shown until a feature module replaces its PANELS entry. */
function ComingSoon({ name }: { name: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center p-8">
      <div className="text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-brand">
          {name}
        </h2>
        <p className="mt-2 text-sm font-medium text-ink-muted">Coming soon</p>
      </div>
    </div>
  );
}

const panel = (name: string): React.ComponentType =>
  function Panel() {
    return <ComingSoon name={name} />;
  };

export const PANELS: Record<string, React.ComponentType> = {
  // Feature modules replace their ComingSoon entry here (one line per module).
  dashboard: panel('Dashboard'),
  kanban: panel('Board'),
  planner: PlannerPage,
  calendar: panel('Calendar'),
  ideas: IdeasPage,
  setup: SettingsPage,
};
