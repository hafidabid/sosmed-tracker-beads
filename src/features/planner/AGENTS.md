# AGENTS.md — `src/features/planner`

**Purpose:** The spreadsheet-style Planner — a year/month-filtered, inline-editable table over `planner_posts`. Every cell edit is instant locally and persists on a 1000ms debounce. Computes Total Engagement + Engagement Rate per row.

## Files

| File | Responsibility |
|---|---|
| `PlannerPage.tsx` | `function PlannerPage()` (no props). Year/month filter selects (filterStore), the table, add-row button + mobile FAB, entries-count footer. Owns delete-confirm state. Exports pure `filterPlannerPosts(posts, year, month)`. |
| `PlannerRow.tsx` | One editable `<tr>`. Renders cells from `usePlannerRow`'s optimistic row; `onChange` → instant, `onBlur` → flush. |
| `usePlannerRow.ts` | **Heavy logic.** Per-row optimistic state + debounced persist (`useDebouncedMutation` wrapping `useUpdatePlannerPost`). Exports pure `deriveDay`, `computeEngagement`, `computeEngagementRate`. |

## Data flow

`usePlannerPosts()` returns ALL workspace posts → `filterPlannerPosts` narrows to the filterStore's `year` + `month` (Full Year / Year-To-Date (YTD) / specific month name) and sorts by `post_date` ascending → one `PlannerRow` per post.

- **Edit:** `setField(field, value)` updates the row's local copy instantly AND accumulates a patch, scheduling a single `useUpdatePlannerPost.mutate({ id, patch })` 1000ms after the last edit (per-row debounce). Rapid edits collapse to one persist with the latest accumulated patch. `flush()` (on blur) persists immediately.
- **Add:** `useAddPlannerPost` with defaults — selected month/year `YYYY-MM-01` (current month for Full Year/YTD), first platform, `status 'Planned'`, `goal 'Awareness'`, zero metrics.
- **Delete:** trash button → ConfirmDialog → `useDeletePlannerPost.mutate(id)`.

## Cell → field map

| Column | Field | Notes |
|---|---|---|
| Day | (derived) | `deriveDay(post_date)`, read-only |
| Date | `post_date` | data layer re-derives `post_month` server-side on write |
| Platform | `platform_id` | select from `usePlatforms` (value = id, label = name) |
| Content Theme | `theme` | |
| References | `reference_url` | |
| Caption | `notes` | |
| Goal | `goal` | `GOALS` |
| Status | `status` | the 4 non-Idea statuses (`KANBAN_COLUMNS` minus `Idea`) |
| Impr | `metric_views` | numeric (coerced) |
| Likes | `metric_likes` | numeric |
| Comm | `metric_comments` | numeric |
| Repost | `metric_reposts` | numeric |
| Saved | `metric_saved` | numeric |
| Total Eng | (computed) | `likes + reposts + comments + saved`, read-only |
| Rate | (computed) | `eng / views * 100` (1dp + `%`), `'0%'` when views 0, read-only |

## Key formulas / invariants (ported from prototype ~1362-1396)

- `engagement = likes + reposts + comments + saved`
- `rate = views > 0 ? (engagement / views * 100).toFixed(1) + '%' : '0%'`
- `deriveDay` parses `YYYY-MM-DD` components (UTC) → no timezone drift; `'-'` for unparseable.
- Filter: post's year = `post_date.split('-')[0]`; month matches by `post_month` (YTD = months up to current).

## Edge cases & gotchas

- **Per-row debounce.** Each row has its own `usePlannerRow`, so edits in different rows persist independently.
- **Patch accumulation.** Touching several fields within one debounce window sends ONE mutation carrying all of them; `flush()` clears the accumulated patch.
- **No platforms.** Add-row shows a toast and no-ops (a post needs a non-null `platform_id`).
- **Metric coercion.** Metric fields are `Number(value) || 0` so empty/NaN inputs persist as 0.

## Where U9 (Excel) plugs in

`PlannerPage.tsx` has a `<div data-toolbar>` in the header row (next to the filter selects), marked with a `U9 TOOLBAR SLOT` comment. U9 injects Template / Import / Export buttons there. U8 renders nothing Excel-related.

## Test entry points

| Test | Covers |
|---|---|
| `usePlannerRow.test.ts` | fake timers: instant local update; single persist 1000ms after last edit; rapid-collapse to latest patch; flush; date edit; pure helpers + `'0%'` rate |
| `PlannerPage.test.tsx` | renders filtered rows; Total Eng + Rate (incl. views=0); year/month filter narrows; add-row defaults + no-platform toast; delete confirm → delete; cancel; toolbar slot present |
