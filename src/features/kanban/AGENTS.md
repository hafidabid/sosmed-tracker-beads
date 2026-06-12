# AGENTS.md — `src/features/kanban`

**Purpose:** The drag-and-drop content board (Unit U10). Five columns (`KANBAN_COLUMNS`): the `Idea` column is backed by `ideas`; the four status columns are `planner_posts` grouped by `status`, filtered to the filter store's year/month. Dragging a card between columns promotes / demotes / moves it. Ported from the prototype `KanbanBoard` (docs/prototype.html ~880-1145).

## Files

| File | Responsibility |
|---|---|
| `KanbanPage.tsx` | `function KanbanPage()` (no props). Year/month filter selects (filterStore), `<DndContext>` wrapping the columns, the add/edit modal, mobile FAB. Exports pure `filterPostsByPeriod(posts, year, month)`. Groups posts by status for the status columns. |
| `KanbanColumn.tsx` | A droppable column (`useDroppable`, id = column name). Grey track, header with count pill, scrollable card list, "New Task" add button. |
| `KanbanCard.tsx` | A draggable card (`useDraggable`) for an idea OR a planner post. Carries `data = { type, id }`. Planner cards show date + goal badge; idea cards show the 💡 Idea Bank tag. Click → edit modal. |
| `useKanbanDrop.ts` | **Heavy logic.** Pure `resolveDrop(...)` decision + the `useKanbanDrop()` wiring hook (DnD end → mutations + toast). Also exports pure `promotionDate(year, month)`. |

## Data flow

`useIdeas()` → Idea column cards. `usePlannerPosts()` → ALL workspace posts → `filterPostsByPeriod` narrows to the store's `year` + `month` (Full Year / Year-To-Date (YTD) / specific month) → grouped by `status` into the four status columns. `usePlatforms()` resolves platform names + the "Multiple" → first-platform rule on promote.

A `<DndContext>` (PointerSensor, 5px activation distance so a click still edits) calls `useKanbanDrop().onDragEnd`. The active draggable's `data.current = { type, id }`; the droppable's `id` is the column name. `resolveDrop` decides the action; the hook looks the entity up and fires the matching mutation.

## Drop-transition matrix (active type × target column → action)

| active \ target | `Idea` | a status column (`Planned`/`In Progress`/`On Hold`/`Publish`) |
|---|---|---|
| **idea** | `noop` | `promote` |
| **planner** | `demote` | `move(status)` — but the wiring hook no-ops when `post.status === targetStatus` |

`resolveDrop` is PURE and column-only (no entity lookups, no same-status check — that lives in the hook, which knows the card's current status). Returns a typed descriptor: `{ kind: 'promote' } | { kind: 'demote' } | { kind: 'move', status } | { kind: 'noop' }`.

## Action → mutation map (in `useKanbanDrop`)

| action | mutation | toast |
|---|---|---|
| `promote` | `usePromoteIdea.mutate({ idea, platforms, options:{ post_date, status: targetColumn, goal: 'Awareness' } })` | "Idea moved to Planner" |
| `demote` | `useDemotePost.mutate(post)` | "Task moved back to Idea Bank" |
| `move` | `useUpdatePlannerPost.mutate({ id, patch:{ status } })` | (none) |
| `noop` | — | — |

- **Promote date:** `promotionDate(year, month)` → `YYYY-MM-01` of the selected specific month, or the **current** month for Full Year / YTD (mirrors the prototype).
- **No platforms:** promote shows "Add a platform in Settings first" and no-ops (a post needs a non-null `platform_id`).

## Promote / demote orphan-compensation note (from the data layer)

Promote/demote are **two-step** (insert + delete) — Supabase has no client transaction. `promoteIdeaToPost` inserts the post (resolving "Multiple" → first platform) then deletes the idea; `demotePostToIdea` inserts the idea then deletes the post. On a partial failure each does a **best-effort compensating delete** and re-throws. **ORPHAN RISK:** if the compensating delete also fails, an extra row remains (workspace-local, RLS-protected) — accepted for the prototype. See `src/features/data/AGENTS.md` → "Promote / demote".

## Modal (add / edit)

One modal reproduces the prototype's bottom-sheet/centered card. `New to <status>` on add, `Edit Task` on edit. Fields: Content Theme (required), Platform (`Multiple` sentinel → `platform_id null`), Target Date (required unless status = Idea), Goal (`GOALS`), Status (`KANBAN_COLUMNS`).

Save routing by (editing type × chosen status):
- create + `Idea` → `useAddIdea`; create + status → `useAddPlannerPost`.
- edit idea→Idea → `useUpdateIdea`; edit planner→status → `useUpdatePlannerPost`.
- edit idea→status → add post + delete idea (promote-on-edit); edit planner→Idea → add idea + delete post (demote-on-edit).
- Delete button → delete the underlying idea/post; empty theme rejects the save (no mutation).

## Edge cases & gotchas

- **Click vs drag:** PointerSensor `activationConstraint.distance: 5` keeps a plain click opening the edit modal instead of starting a drag.
- **Same-status move:** `resolveDrop` still returns `move(sameStatus)`; the hook compares `post.status` and skips the mutation.
- **Idea cards ignore the period filter** — ideas have no date; only the four status columns are year/month-filtered.
- **"Multiple" platform** resolves to the first workspace platform on promote / on save into a status (planner_posts.platform_id is NOT NULL).

## Test entry points

| Test | Covers |
|---|---|
| `useKanbanDrop.test.ts` | PURE `resolveDrop` for every matrix cell (idea→Planned = promote, planner→Idea = demote, planner→On Hold = move, idea→Idea = noop, same-status move note, multiple-idea promote note) + `promotionDate` (specific month vs Full Year/YTD). dnd-kit drags are NOT simulated. |
| `KanbanPage.test.tsx` | five columns render; Idea column shows ideas, status columns show posts grouped by status + filtered by store year/month; count pills; add modal on Idea → `useAddIdea`, on a status → `useAddPlannerPost`; clicking a card opens the pre-filled edit modal. |
