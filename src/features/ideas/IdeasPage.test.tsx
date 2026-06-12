import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { Idea } from '@/features/data/queries/ideas';
import type { Platform } from '@/features/data/queries/platforms';

// Keep the data layer fully mocked: no supabase, no React Query.
vi.mock('@/lib/supabase', () => ({ supabase: {} }));

const useIdeas = vi.fn();
const usePlatforms = vi.fn();
const deleteMutate = vi.fn();
const useDeleteIdea = vi.fn(() => ({ mutateAsync: deleteMutate }));

vi.mock('@/features/data/hooks/useIdeas', () => ({
  useIdeas: () => useIdeas(),
  useDeleteIdea: () => useDeleteIdea(),
  // Unused here but imported by IdeaModal transitively.
  useAddIdea: () => ({ mutateAsync: vi.fn() }),
  useUpdateIdea: () => ({ mutateAsync: vi.fn() }),
}));

vi.mock('@/features/data/hooks/usePlatforms', () => ({
  usePlatforms: () => usePlatforms(),
}));

vi.mock('@/features/data/hooks/usePlannerPosts', () => ({
  useAddPlannerPost: () => ({ mutateAsync: vi.fn() }),
}));

const showToast = vi.fn();
vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

import { IdeasPage } from './IdeasPage';

const platforms: Platform[] = [
  { id: 'p1', workspace_id: 'w1', name: 'Instagram', created_at: '' },
  { id: 'p2', workspace_id: 'w1', name: 'YouTube', created_at: '' },
];

function makeIdea(overrides: Partial<Idea> = {}): Idea {
  return {
    id: 'i1',
    workspace_id: 'w1',
    platform_id: 'p1',
    theme: 'Launch teaser',
    reference_url: 'https://example.com',
    notes: 'Use reel',
    created_at: '',
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  usePlatforms.mockReturnValue({ data: platforms });
});

describe('IdeasPage', () => {
  it('renders ideas from the mocked useIdeas hook', () => {
    useIdeas.mockReturnValue({
      data: [
        makeIdea(),
        makeIdea({ id: 'i2', theme: 'Multi push', platform_id: null }),
      ],
    });

    render(<IdeasPage />);

    expect(screen.getByText('Launch teaser')).toBeInTheDocument();
    expect(screen.getByText('Multi push')).toBeInTheDocument();
    // platform_id 'p1' maps to its name; null maps to "Multiple".
    expect(screen.getByText('Instagram')).toBeInTheDocument();
    expect(screen.getByText('Multiple')).toBeInTheDocument();
  });

  it('shows the empty state when there are no ideas', () => {
    useIdeas.mockReturnValue({ data: [] });
    render(<IdeasPage />);
    expect(screen.getByText('No ideas yet.')).toBeInTheDocument();
  });

  it('delete shows a confirm dialog then calls useDeleteIdea', async () => {
    deleteMutate.mockResolvedValue(undefined);
    useIdeas.mockReturnValue({ data: [makeIdea()] });

    render(<IdeasPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Delete idea' }));

    // ConfirmDialog appears.
    const dialog = screen.getByRole('dialog', { name: 'Delete Idea' });
    expect(dialog).toBeInTheDocument();

    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Delete' })
    );

    expect(deleteMutate).toHaveBeenCalledWith('i1');
  });

  it('does not delete when the confirm is cancelled', async () => {
    useIdeas.mockReturnValue({ data: [makeIdea()] });
    render(<IdeasPage />);

    await userEvent.click(screen.getByRole('button', { name: 'Delete idea' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Idea' });
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' })
    );

    expect(deleteMutate).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('dialog', { name: 'Delete Idea' })
    ).not.toBeInTheDocument();
  });
});
