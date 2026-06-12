/**
 * useKanbanDrop — the heavy drop logic for the Kanban board.
 *
 * Two exports:
 *   - `resolveDrop(...)` — a PURE function that maps an (active card type ×
 *     target column) to a typed action descriptor. No React, no mutations, no
 *     side effects — unit-tested in isolation (the dnd-kit drag itself is
 *     unreliable to simulate in jsdom, so the decision is the tested surface).
 *   - `useKanbanDrop()` — a hook that wires a dnd-kit `DragEndEvent` to the data
 *     mutations (promote / demote / move) and the toast, using `resolveDrop` to
 *     decide what to do.
 *
 * Drop rules ported from the prototype `KanbanBoard.handleDrop`
 * (docs/prototype.html ~891-925):
 *   - idea dropped on a NON-Idea column  → promote (insert post + delete idea)
 *   - planner dropped on the Idea column → demote (insert idea + delete post)
 *   - planner dropped on another status  → move (update status)
 *   - dropping on the SAME column, or idea → Idea → noop
 */
import { useCallback } from 'react';
import type { DragEndEvent } from '@dnd-kit/core';
import { useToast } from '@/components/ui/toast';
import { MONTHS } from '@/lib/constants';
import type { KanbanColumn, PlannerStatus } from '@/lib/constants';
import {
  usePromoteIdea,
  useDemotePost,
  useUpdatePlannerPost,
} from '@/features/data/hooks/usePlannerPosts';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Idea } from '@/features/data/queries/ideas';
import type { Platform } from '@/features/data/queries/platforms';

/** The kind of card being dragged. `idea` = ideas table, `planner` = planner_posts. */
export type ActiveType = 'idea' | 'planner';

/** Typed descriptor returned by the PURE `resolveDrop` decision. */
export type DropAction =
  | { kind: 'promote' }
  | { kind: 'demote' }
  | { kind: 'move'; status: PlannerStatus }
  | { kind: 'noop' };

export interface ResolveDropInput {
  activeType: ActiveType;
  /** The dragged card's id (idea id or planner-post id). */
  activeId: string;
  /** The column the card was dropped on. */
  targetColumn: KanbanColumn;
}

/**
 * PURE drop decision. Given the dragged card's type and the target column,
 * returns the action descriptor. No side effects — see the rules in the module
 * header. The same-column / idea→Idea cases collapse to `noop`.
 */
export function resolveDrop({
  activeType,
  targetColumn,
}: ResolveDropInput): DropAction {
  if (activeType === 'idea') {
    // Idea → a status column promotes it; Idea → Idea is a no-op.
    if (targetColumn === 'Idea') return { kind: 'noop' };
    return { kind: 'promote' };
  }

  // activeType === 'planner'
  if (targetColumn === 'Idea') return { kind: 'demote' };
  // Planner → a status column moves it (the same-status case is treated as
  // noop by the wiring hook, which knows the card's current status).
  return { kind: 'move', status: targetColumn };
}

/**
 * Default `YYYY-MM-01` post date used when promoting an idea. Mirrors the
 * prototype: a specific selected month uses that month; Full Year / YTD fall
 * back to the current month. Exported for the wiring hook + tests.
 */
export function promotionDate(year: string, month: string): string {
  const currentMonthIndex = new Date().getMonth();
  const monthName =
    month === 'Full Year' || month === 'Year-To-Date (YTD)'
      ? MONTHS[currentMonthIndex]
      : (month as (typeof MONTHS)[number]);
  const monthNum = String(MONTHS.indexOf(monthName) + 1).padStart(2, '0');
  return `${year}-${monthNum}-01`;
}

export interface UseKanbanDropArgs {
  /** All ideas (to look up the dragged idea on promote). */
  ideas: Idea[];
  /** All planner posts (to look up the dragged post on demote/move). */
  posts: PlannerPost[];
  /** Workspace platforms (for "Multiple" → first-platform resolution on promote). */
  platforms: Platform[];
  /** Selected year/month from the filter store (for the default promote date). */
  year: string;
  month: string;
}

/**
 * Wire dnd-kit drag-end events to the data mutations. Returns an `onDragEnd`
 * handler to hand to `<DndContext>`. The active draggable carries
 * `data.current = { type, id }`; the droppable's id is the column name.
 */
export function useKanbanDrop({
  ideas,
  posts,
  platforms,
  year,
  month,
}: UseKanbanDropArgs) {
  const { showToast } = useToast();
  const promoteIdea = usePromoteIdea();
  const demotePost = useDemotePost();
  const updatePost = useUpdatePlannerPost();

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over) return;

      const activeData = active.data.current as
        | { type: ActiveType; id: string }
        | undefined;
      if (!activeData) return;

      const targetColumn = over.id as KanbanColumn;
      const action = resolveDrop({
        activeType: activeData.type,
        activeId: activeData.id,
        targetColumn,
      });

      switch (action.kind) {
        case 'promote': {
          const idea = ideas.find((i) => i.id === activeData.id);
          if (!idea) return;
          if (platforms.length === 0) {
            showToast('Add a platform in Settings first');
            return;
          }
          promoteIdea.mutate(
            {
              idea,
              platforms,
              options: {
                post_date: promotionDate(year, month),
                status: targetColumn,
                goal: 'Awareness',
              },
            },
            { onSuccess: () => showToast('Idea moved to Planner') }
          );
          return;
        }
        case 'demote': {
          const post = posts.find((p) => p.id === activeData.id);
          if (!post) return;
          demotePost.mutate(post, {
            onSuccess: () => showToast('Task moved back to Idea Bank'),
          });
          return;
        }
        case 'move': {
          const post = posts.find((p) => p.id === activeData.id);
          if (!post) return;
          // Same-status drop is a no-op (nothing changed).
          if (post.status === action.status) return;
          updatePost.mutate({
            id: post.id,
            patch: { status: action.status },
          });
          return;
        }
        case 'noop':
        default:
          return;
      }
    },
    [ideas, posts, platforms, year, month, promoteIdea, demotePost, updatePost, showToast]
  );

  return { onDragEnd };
}
