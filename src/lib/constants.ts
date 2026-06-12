/** Shared, typed constants ported from the prototype (docs/prototype.html ~47-65). */

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const YEARS = ['2025', '2026', '2027', '2028', '2029', '2030'] as const;

export const GOALS = [
  'Branding',
  'Awareness',
  'Conversion',
  'Engagement',
  'Educational',
  'Other',
] as const;

export const METRICS = [
  'views',
  'likes',
  'comment',
  'repost',
  'saved',
  'engagement',
] as const;

export const KANBAN_COLUMNS = [
  'Idea',
  'Planned',
  'In Progress',
  'On Hold',
  'Publish',
] as const;

/** Metric chart colors (prototype ~58-65). */
export const METRIC_COLORS: Record<(typeof METRICS)[number], string> = {
  views: '#00A9E0', // Cyan
  likes: '#FF3B30', // Red
  comment: '#FF9500', // Orange
  repost: '#AF52DE', // Purple
  saved: '#FFCC00', // Gold
  engagement: '#0B4A7B', // Dark Blue
};

/** Human-readable metric labels. */
export const METRIC_LABELS: Record<(typeof METRICS)[number], string> = {
  views: 'Impressions',
  likes: 'Likes',
  comment: 'Comments',
  repost: 'Shares',
  saved: 'Saved',
  engagement: 'Total Eng.',
};

export type Month = (typeof MONTHS)[number];
export type Day = (typeof DAYS)[number];
export type Year = (typeof YEARS)[number];
export type Goal = (typeof GOALS)[number];
export type Metric = (typeof METRICS)[number];
export type KanbanColumn = (typeof KANBAN_COLUMNS)[number];

/** Planner status set — `Idea` is NOT a status (it is the ideas table). */
export type PlannerStatus = 'Planned' | 'In Progress' | 'On Hold' | 'Publish';
