/**
 * useKanbanDrop unit tests — the PURE `resolveDrop` decision for every cell of
 * the (active type × target column) matrix. dnd-kit drag simulation is
 * unreliable in jsdom, so the decision logic is the tested surface (per the
 * unit spec). Also covers the `promotionDate` helper.
 */
import { describe, it, expect } from 'vitest';
import { resolveDrop, promotionDate, type DropAction } from './useKanbanDrop';
import { KANBAN_COLUMNS } from '@/lib/constants';
import type { PlannerStatus } from '@/lib/constants';

const STATUS_COLUMNS: PlannerStatus[] = [
  'Planned',
  'In Progress',
  'On Hold',
  'Publish',
];

describe('resolveDrop — drop-transition matrix', () => {
  it('idea → a status column = promote (e.g. Planned)', () => {
    expect(
      resolveDrop({ activeType: 'idea', activeId: 'i1', targetColumn: 'Planned' })
    ).toEqual<DropAction>({ kind: 'promote' });
  });

  it('idea → EVERY status column = promote', () => {
    for (const col of STATUS_COLUMNS) {
      expect(
        resolveDrop({ activeType: 'idea', activeId: 'i1', targetColumn: col })
      ).toEqual<DropAction>({ kind: 'promote' });
    }
  });

  it('idea → Idea = noop', () => {
    expect(
      resolveDrop({ activeType: 'idea', activeId: 'i1', targetColumn: 'Idea' })
    ).toEqual<DropAction>({ kind: 'noop' });
  });

  it('planner → Idea = demote', () => {
    expect(
      resolveDrop({ activeType: 'planner', activeId: 'p1', targetColumn: 'Idea' })
    ).toEqual<DropAction>({ kind: 'demote' });
  });

  it('planner → "On Hold" = move(On Hold)', () => {
    expect(
      resolveDrop({
        activeType: 'planner',
        activeId: 'p1',
        targetColumn: 'On Hold',
      })
    ).toEqual<DropAction>({ kind: 'move', status: 'On Hold' });
  });

  it('planner → a status column returns move carrying that status', () => {
    for (const col of STATUS_COLUMNS) {
      expect(
        resolveDrop({ activeType: 'planner', activeId: 'p1', targetColumn: col })
      ).toEqual<DropAction>({ kind: 'move', status: col });
    }
  });

  it('planner → same status returns move(sameStatus) — the wiring hook treats a same-status move as a no-op', () => {
    // resolveDrop is PURE and column-only: it returns move('On Hold') here. The
    // useKanbanDrop hook compares against the post's current status and skips
    // the mutation when they match (verified via the move semantics).
    expect(
      resolveDrop({
        activeType: 'planner',
        activeId: 'p1',
        targetColumn: 'On Hold',
      })
    ).toEqual<DropAction>({ kind: 'move', status: 'On Hold' });
  });

  it('covers the full matrix — every (type × column) resolves to a defined action', () => {
    for (const col of KANBAN_COLUMNS) {
      for (const type of ['idea', 'planner'] as const) {
        const action = resolveDrop({
          activeType: type,
          activeId: 'x',
          targetColumn: col,
        });
        expect(['promote', 'demote', 'move', 'noop']).toContain(action.kind);
      }
    }
  });

  it('multiple-idea promote note: each idea drop independently resolves to promote (promotion resolves "Multiple" → first platform in the data layer)', () => {
    const first = resolveDrop({
      activeType: 'idea',
      activeId: 'idea-a',
      targetColumn: 'Planned',
    });
    const second = resolveDrop({
      activeType: 'idea',
      activeId: 'idea-b',
      targetColumn: 'In Progress',
    });
    expect(first).toEqual<DropAction>({ kind: 'promote' });
    expect(second).toEqual<DropAction>({ kind: 'promote' });
  });
});

describe('promotionDate', () => {
  it('uses the selected specific month as YYYY-MM-01', () => {
    expect(promotionDate('2026', 'March')).toBe('2026-03-01');
    expect(promotionDate('2027', 'December')).toBe('2027-12-01');
  });

  it('falls back to the current month for Full Year / YTD', () => {
    const monthNum = String(new Date().getMonth() + 1).padStart(2, '0');
    expect(promotionDate('2026', 'Full Year')).toBe(`2026-${monthNum}-01`);
    expect(promotionDate('2026', 'Year-To-Date (YTD)')).toBe(
      `2026-${monthNum}-01`
    );
  });
});
