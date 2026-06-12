import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { Platform } from '@/features/data/queries/platforms';

// Mock supabase so the queries module (imported for resolvePlatformId) is inert.
vi.mock('@/lib/supabase', () => ({ supabase: {} }));

const addMutate = vi.fn();
const updateMutate = vi.fn();
const addPlannerMutate = vi.fn();
const usePlatforms = vi.fn();

vi.mock('@/features/data/hooks/useIdeas', () => ({
  useAddIdea: () => ({ mutateAsync: addMutate }),
  useUpdateIdea: () => ({ mutateAsync: updateMutate }),
}));

vi.mock('@/features/data/hooks/usePlatforms', () => ({
  usePlatforms: () => usePlatforms(),
}));

vi.mock('@/features/data/hooks/usePlannerPosts', () => ({
  useAddPlannerPost: () => ({ mutateAsync: addPlannerMutate }),
}));

const showToast = vi.fn();
vi.mock('@/components/ui/toast', () => ({
  useToast: () => ({ showToast }),
}));

import { IdeaModal } from './IdeaModal';

const platforms: Platform[] = [
  { id: 'p1', workspace_id: 'w1', name: 'Instagram', created_at: '' },
  { id: 'p2', workspace_id: 'w1', name: 'YouTube', created_at: '' },
];

beforeEach(() => {
  vi.clearAllMocks();
  usePlatforms.mockReturnValue({ data: platforms });
  addMutate.mockResolvedValue({ id: 'new' });
  addPlannerMutate.mockResolvedValue({ id: 'post' });
});

describe('IdeaModal create', () => {
  it('calls useAddIdea with {theme, platform_id, reference_url, notes}', async () => {
    render(<IdeaModal open onClose={() => {}} />);

    await userEvent.type(
      screen.getByLabelText('Content Idea'),
      'Behind the scenes'
    );
    await userEvent.selectOptions(screen.getByLabelText('Platform'), 'p2');
    await userEvent.type(
      screen.getByLabelText('Reference Link'),
      'https://ref.example'
    );
    await userEvent.type(screen.getByLabelText('Notes'), 'short clip');

    await userEvent.click(screen.getByRole('button', { name: 'Save Idea' }));

    expect(addMutate).toHaveBeenCalledWith({
      theme: 'Behind the scenes',
      platform_id: 'p2',
      reference_url: 'https://ref.example',
      notes: 'short clip',
    });
    expect(addPlannerMutate).not.toHaveBeenCalled();
  });

  it('selecting "Multiple" yields platform_id null', async () => {
    render(<IdeaModal open onClose={() => {}} />);

    await userEvent.type(screen.getByLabelText('Content Idea'), 'Generic idea');
    // Default platform is already "Multiple", but select it explicitly.
    await userEvent.selectOptions(
      screen.getByLabelText('Platform'),
      'Multiple'
    );

    await userEvent.click(screen.getByRole('button', { name: 'Save Idea' }));

    expect(addMutate).toHaveBeenCalledWith(
      expect.objectContaining({ platform_id: null })
    );
  });

  it('checking "Push to Planner" also calls useAddPlannerPost', async () => {
    render(<IdeaModal open onClose={() => {}} />);

    await userEvent.type(screen.getByLabelText('Content Idea'), 'Pushed idea');
    await userEvent.selectOptions(screen.getByLabelText('Platform'), 'p1');

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Push to Content Planner' })
    );
    await userEvent.selectOptions(screen.getByLabelText('Goal'), 'Conversion');

    await userEvent.click(screen.getByRole('button', { name: 'Save Idea' }));

    expect(addMutate).toHaveBeenCalledTimes(1);
    expect(addPlannerMutate).toHaveBeenCalledTimes(1);
    expect(addPlannerMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        platform_id: 'p1',
        theme: 'Pushed idea',
        goal: 'Conversion',
        status: 'Planned',
      })
    );
  });

  it('resolves a "Multiple" push to the first platform', async () => {
    render(<IdeaModal open onClose={() => {}} />);

    await userEvent.type(screen.getByLabelText('Content Idea'), 'Multi idea');
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Push to Content Planner' })
    );
    await userEvent.click(screen.getByRole('button', { name: 'Save Idea' }));

    expect(addPlannerMutate).toHaveBeenCalledWith(
      expect.objectContaining({ platform_id: 'p1' })
    );
  });

  it('rejects an empty theme (no mutation)', async () => {
    render(<IdeaModal open onClose={() => {}} />);

    // Submit with no theme entered.
    await userEvent.click(screen.getByRole('button', { name: 'Save Idea' }));

    expect(addMutate).not.toHaveBeenCalled();
    expect(addPlannerMutate).not.toHaveBeenCalled();
  });
});

describe('IdeaModal edit', () => {
  it('calls useUpdateIdea and hides the push option', async () => {
    render(
      <IdeaModal
        open
        onClose={() => {}}
        idea={{
          id: 'i9',
          workspace_id: 'w1',
          platform_id: 'p1',
          theme: 'Old theme',
          reference_url: null,
          notes: null,
          created_at: '',
        }}
      />
    );

    // No push-to-planner checkbox in edit mode.
    expect(
      screen.queryByRole('checkbox', { name: 'Push to Content Planner' })
    ).not.toBeInTheDocument();

    const themeInput = screen.getByLabelText('Content Idea');
    await userEvent.clear(themeInput);
    await userEvent.type(themeInput, 'New theme');

    await userEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

    expect(updateMutate).toHaveBeenCalledWith({
      id: 'i9',
      patch: {
        theme: 'New theme',
        platform_id: 'p1',
        reference_url: null,
        notes: null,
      },
    });
    expect(addMutate).not.toHaveBeenCalled();
  });
});
