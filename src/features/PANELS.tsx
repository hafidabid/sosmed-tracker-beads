import * as React from 'react';

import { CalendarPage } from '@/features/calendar/CalendarPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { IdeasPage } from '@/features/ideas/IdeasPage';
import { KanbanPage } from '@/features/kanban/KanbanPage';
import { PlannerPage } from '@/features/planner/PlannerPage';
import { SettingsPage } from '@/features/settings/SettingsPage';

/**
 * Tab-id → panel component map. Keys must match AppShell nav ids
 * (see src/components/AppShell.tsx): dashboard, kanban, planner, calendar,
 * ideas, setup.
 */
export const PANELS: Record<string, React.ComponentType> = {
  dashboard: DashboardPage,
  kanban: KanbanPage,
  planner: PlannerPage,
  calendar: CalendarPage,
  ideas: IdeasPage,
  setup: SettingsPage,
};
