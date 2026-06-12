/**
 * KanbanPage tests — columns render with counts from mocked useIdeas +
 * usePlannerPosts; the Idea column shows ideas and the status columns show posts
 * filtered to the filter store's year/month; opening the add modal and saving
 * calls the right mutation (useAddIdea for the Idea column, useAddPlannerPost
 * for a status column).
 *
 * The data hooks and toast are mocked; the real Zustand filterStore is driven
 * directly so the local year/month filtering path is exercised. dnd-kit drags
 * are NOT simulated (unreliable in jsdom) — the drop logic is tested in
 * useKanbanDrop.test.ts.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Idea } from '@/features/data/queries/ideas';
import type { Platform } from '@/features/data/queries/platforms';
import { useFilterStore } from '@/stores/filterStore';

vi.mock('@/lib/supabase', () => ({ supabase: {} }));

const addIdeaMutate = vi.fn();
const updateIdeaMutate = vi.fn();
const deleteIdeaMutate = vi.fn();
const addPostMutate = vi.fn();
const updatePostMutate = vi.fn();
const deletePostMutate = vi.fn();
const promoteMutate = vi.fn();
const demoteMutate = vi.fn();
const showToast = vi.fn();

let mockIdeas: Idea[] = [];
let mockPosts: PlannerPost[] = [];
let mockPlatforms: Platform[] = [];

vi.mock('@/features/data/hooks/useIdeas', () => ({
  useIdeas: () => ({ data: mockIdeas }),
  useAddIdea: () => ({ mutateAsync: addIdeaMutate }),
  useUpdateIdea: () => ({ mutateAsync: updateIdeaMutate }),
  useDeleteIdea: () => ({ mutateAsync: deleteIdeaMutate }),
}));

vi.mock('@/features/data/hooks/usePlannerPosts', () => ({
  usePlannerPosts: () => ({ data: mockPosts }),
  useAddPlannerPost: () => ({ mutateAsync: addPostMutate }),
  useUpdatePlannerPost: () => ({ mutate: updatePostMutate, mutateAsync: updatePostMutate }),
  useDeletePlannerPost: () => ({ mutateAsync: deletePostMutate }),
  usePromoteIdea: () => ({ mutate: promoteMutate }),
  useDemotePost: () => ({ mutate: demoteMutate }),
}));

vi.mock('@/features/data/hooks/usePlatforms', () => ({
  usePlatforms: () => ({ data: mockPlatforms }),
}));

vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

import { KanbanPage } from './KanbanPage';

const PLATFORMS: Platform[] = [
  { id: 'plat-1', workspace_id: 'ws-1', name: 'Instagram', created_at: '' },
  { id: 'plat-2', workspace_id: 'ws-1', name: 'LinkedIn', created_at: '' },
];

function makeIdea(overrides: Partial<Idea> = {}): Idea {
  return {
    id: 'i1',
    workspace_id: 'ws-1',
    platform_id: 'plat-1',
    theme: 'Launch teaser',
    reference_url: null,
    notes: null,
    created_at: '',
    ...overrides,
  };
}

function makePost(overrides: Partial<PlannerPost>): PlannerPost {
  return {
    id: 'p1',
    workspace_id: 'ws-1',
    platform_id: 'plat-1',
    post_date: '2026-03-10',
    post_month: 'March',
    theme: 'Planned post',
    reference_url: null,
    notes: null,
    goal: 'Awareness',
    status: 'Planned',
    metric_views: 0,
    metric_likes: 0,
    metric_comments: 0,
    metric_reposts: 0,
    metric_saved: 0,
    created_at: '',
    ...overrides,
  };
}

/** Find a column track by its header label. */
function column(name: string): HTMLElement {
  const heading = screen.getByText(name, { selector: 'span' });
  return heading.closest('[data-column]') as HTMLElement;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockIdeas = [];
  mockPosts = [];
  mockPlatforms = PLATFORMS;
  useFilterStore.setState({ year: '2026', month: 'Full Year' });
});

describe('KanbanPage', () => {
  it('renders all five columns', () => {
    render(<KanbanPage />);
    for (const col of ['Idea', 'Planned', 'In Progress', 'On Hold', 'Publish']) {
      expect(column(col)).toBeInTheDocument();
    }
  });

  it('Idea column shows ideas; status columns show posts grouped by status', () => {
    mockIdeas = [makeIdea({ id: 'i1', theme: 'Idea one' })];
    mockPosts = [
      makePost({ id: 'p1', theme: 'Plan A', status: 'Planned' }),
      makePost({ id: 'p2', theme: 'Hold B', status: 'On Hold' }),
    ];
    render(<KanbanPage />);

    expect(within(column('Idea')).getByText('Idea one')).toBeInTheDocument();
    expect(within(column('Idea')).getByText('💡 Idea Bank')).toBeInTheDocument();
    expect(within(column('Planned')).getByText('Plan A')).toBeInTheDocument();
    expect(within(column('On Hold')).getByText('Hold B')).toBeInTheDocument();
    // Plan A is not in the On Hold column.
    expect(within(column('On Hold')).queryByText('Plan A')).not.toBeInTheDocument();
  });

  it('column count pills reflect the number of cards', () => {
    mockIdeas = [makeIdea({ id: 'i1' }), makeIdea({ id: 'i2' })];
    mockPosts = [
      makePost({ id: 'p1', status: 'Planned' }),
      makePost({ id: 'p2', status: 'Planned' }),
      makePost({ id: 'p3', status: 'Publish' }),
    ];
    render(<KanbanPage />);

    expect(within(column('Idea')).getByText('2')).toBeInTheDocument();
    expect(within(column('Planned')).getByText('2')).toBeInTheDocument();
    expect(within(column('Publish')).getByText('1')).toBeInTheDocument();
    expect(within(column('On Hold')).getByText('0')).toBeInTheDocument();
  });

  it('status columns are filtered by the store year/month', () => {
    mockPosts = [
      makePost({ id: 'mar', post_date: '2026-03-10', post_month: 'March', theme: 'March post' }),
      makePost({ id: 'apr', post_date: '2026-04-10', post_month: 'April', theme: 'April post' }),
      makePost({ id: 'old', post_date: '2025-03-10', post_month: 'March', theme: '2025 post' }),
    ];

    const { rerender } = render(<KanbanPage />);
    // Full Year 2026 → both 2026 posts, not the 2025 one.
    expect(within(column('Planned')).getByText('March post')).toBeInTheDocument();
    expect(within(column('Planned')).getByText('April post')).toBeInTheDocument();
    expect(within(column('Planned')).queryByText('2025 post')).not.toBeInTheDocument();

    useFilterStore.setState({ month: 'March' });
    rerender(<KanbanPage />);
    expect(within(column('Planned')).getByText('March post')).toBeInTheDocument();
    expect(within(column('Planned')).queryByText('April post')).not.toBeInTheDocument();
  });

  it('opening the add modal on a status column and saving calls useAddPlannerPost', async () => {
    const user = userEvent.setup();
    useFilterStore.setState({ year: '2026', month: 'May' });
    render(<KanbanPage />);

    // Each column has its own "New Task" button; the Planned one is index 1.
    const plannedAdd = within(column('Planned')).getByRole('button', {
      name: /New Task/i,
    });
    await user.click(plannedAdd);

    // Modal open, pre-set to the Planned status.
    await user.type(screen.getByLabelText('Content Theme'), 'New planned task');
    await user.click(screen.getByRole('button', { name: 'Save Task' }));

    expect(addPostMutate).toHaveBeenCalledTimes(1);
    const arg = addPostMutate.mock.calls[0][0];
    expect(arg.theme).toBe('New planned task');
    expect(arg.status).toBe('Planned');
    expect(arg.post_date).toBe('2026-05-01');
    expect(arg.platform_id).toBe('plat-1');
    expect(addIdeaMutate).not.toHaveBeenCalled();
  });

  it('opening the add modal on the Idea column and saving calls useAddIdea', async () => {
    const user = userEvent.setup();
    render(<KanbanPage />);

    const ideaAdd = within(column('Idea')).getByRole('button', {
      name: /New Task/i,
    });
    await user.click(ideaAdd);

    await user.type(screen.getByLabelText('Content Theme'), 'Fresh idea');
    await user.click(screen.getByRole('button', { name: 'Save Task' }));

    expect(addIdeaMutate).toHaveBeenCalledTimes(1);
    expect(addIdeaMutate.mock.calls[0][0].theme).toBe('Fresh idea');
    expect(addPostMutate).not.toHaveBeenCalled();
  });

  it('clicking a planner card opens the edit modal pre-filled', async () => {
    const user = userEvent.setup();
    mockPosts = [makePost({ id: 'p1', theme: 'Editable post', status: 'Planned' })];
    render(<KanbanPage />);

    await user.click(screen.getByText('Editable post'));

    expect(screen.getByText('Edit Task')).toBeInTheDocument();
    expect(screen.getByLabelText('Content Theme')).toHaveValue('Editable post');
  });
});
