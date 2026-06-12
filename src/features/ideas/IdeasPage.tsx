import * as React from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useToast } from '@/components/ui/toast';
import { useIdeas, useDeleteIdea } from '@/features/data/hooks/useIdeas';
import { usePlatforms } from '@/features/data/hooks/usePlatforms';
import type { Idea } from '@/features/data/queries/ideas';
import { IdeaModal } from './IdeaModal';

/**
 * Idea Bank — a table of content ideas with add/edit/delete and an optional
 * push-to-planner on create. Reproduces the prototype `IdeasBank`
 * (docs/prototype.html ~1582-1737).
 */
export function IdeasPage() {
  const { showToast } = useToast();
  const ideasQuery = useIdeas();
  const platformsQuery = usePlatforms();
  const deleteIdea = useDeleteIdea();

  const ideas = ideasQuery.data ?? [];
  const platforms = platformsQuery.data ?? [];

  /** Map a nullable platform_id to a display name (null → "Multiple"). */
  const platformName = React.useCallback(
    (platformId: string | null): string => {
      if (platformId === null) return 'Multiple';
      return platforms.find((p) => p.id === platformId)?.name ?? 'Multiple';
    },
    [platforms]
  );

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Idea | null>(null);
  const [deleteId, setDeleteId] = React.useState<string | null>(null);

  const handleAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const handleEdit = (idea: Idea) => {
    setEditing(idea);
    setModalOpen(true);
  };

  const confirmDelete = async () => {
    if (deleteId === null) return;
    await deleteIdea.mutateAsync(deleteId);
    setDeleteId(null);
    showToast('Idea deleted');
  };

  return (
    <div className="space-y-6 h-full flex flex-col relative pb-10">
      <ConfirmDialog
        isOpen={deleteId !== null}
        title="Delete Idea"
        message="Are you sure you want to permanently delete this idea?"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteId(null)}
      />

      <div className="flex justify-end items-center">
        <button
          type="button"
          onClick={handleAdd}
          className="hidden sm:flex bg-brand hover:bg-brand-hover text-white px-5 py-2.5 rounded-xl font-medium text-[14px] shadow-sm items-center gap-1.5 transition-colors"
        >
          <Plus size={18} /> New Idea
        </button>
      </div>

      <div className="bg-white rounded-[24px] shadow-sm flex-1 flex flex-col overflow-hidden border border-[#E5E5EA]">
        <div className="flex-1 overflow-auto custom-scrollbar">
          <table className="w-full text-left whitespace-nowrap min-w-full">
            <thead className="bg-[#F4F7F9] text-[#8E8E93] text-[11px] uppercase tracking-widest font-medium sticky top-0 z-10 border-b border-[#E5E5EA]">
              <tr>
                <th className="p-4 w-1/3">Content Idea</th>
                <th className="p-4">Platform</th>
                <th className="p-4">Reference Link</th>
                <th className="p-4">Notes</th>
                <th className="p-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5EA]">
              {ideas.map((idea) => (
                <tr
                  key={idea.id}
                  className="hover:bg-[#F4F7F9]/50 transition-colors"
                >
                  <td className="p-4 font-medium text-[#1C1C1E] text-[14px] whitespace-normal">
                    {idea.theme}
                  </td>
                  <td className="p-4">
                    <span className="bg-[#E5E5EA] text-[#1C1C1E] px-2.5 py-1 rounded-md text-[12px] font-medium uppercase tracking-wider">
                      {platformName(idea.platform_id)}
                    </span>
                  </td>
                  <td className="p-4 text-[14px] text-brand">
                    {idea.reference_url ? (
                      <a
                        href={idea.reference_url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline"
                      >
                        {idea.reference_url}
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="p-4 text-[#8E8E93] text-[14px] whitespace-normal">
                    {idea.notes || '-'}
                  </td>
                  <td className="p-4">
                    <div className="flex justify-center gap-3">
                      <button
                        type="button"
                        aria-label="Edit idea"
                        onClick={() => handleEdit(idea)}
                        className="p-1.5 rounded-lg text-brand bg-brand-light"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete idea"
                        onClick={() => setDeleteId(idea.id)}
                        className="text-[#FF3B30] p-1.5 bg-[#FF3B30]/10 rounded-lg"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {ideas.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="p-10 text-center text-[#8E8E93] font-medium text-[14px]"
                  >
                    No ideas yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <button
        type="button"
        aria-label="New Idea"
        onClick={handleAdd}
        className="md:hidden fixed bottom-[76px] right-4 w-14 h-14 rounded-full bg-brand shadow-[0_4px_12px_rgba(11,74,123,0.3)] flex items-center justify-center text-white z-40 transition-transform active:scale-95"
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>

      <IdeaModal
        open={modalOpen}
        idea={editing}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}

export default IdeasPage;
