import { useState } from 'react';
import { X } from 'lucide-react';
import {
  usePlatforms,
  useAddPlatform,
  useDeletePlatform,
} from '@/features/data/hooks/usePlatforms';
import type { Platform } from '@/features/data/queries/platforms';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useToast } from '@/components/ui/toast';

const BRAND_PRIMARY = '#0B4A7B';

const CASCADE_WARNING =
  'Deleting this platform will also delete ALL ideas and planner posts associated with it. This cannot be undone.';

/**
 * Platforms & Channels configuration card. Reproduces the prototype `Setup`
 * platforms list (docs/prototype.html ~1797-1817): rounded card, per-platform
 * delete with a SEVERE cascade-warning ConfirmDialog, and an inline add form
 * that ignores empty/duplicate names.
 */
export function PlatformList() {
  const { data: platforms = [] } = usePlatforms();
  const addPlatform = useAddPlatform();
  const deletePlatform = useDeletePlatform();
  const { showToast } = useToast();

  const [newPlatform, setNewPlatform] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Platform | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPlatform.trim();
    if (!name) return;
    const duplicate = platforms.some(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) return;
    addPlatform.mutate(name, {
      onSuccess: () => showToast(`Platform ${name} added`),
    });
    setNewPlatform('');
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const name = pendingDelete.name;
    deletePlatform.mutate(pendingDelete.id, {
      onSuccess: () => showToast(`Platform ${name} deleted`),
    });
    setPendingDelete(null);
  };

  return (
    <div className="max-w-2xl">
      <div className="px-4 mb-2 text-[12px] font-medium text-[#8E8E93] uppercase tracking-wider">
        Platforms &amp; Channels
      </div>
      <div className="bg-white rounded-[20px] overflow-hidden shadow-sm border border-[#E5E5EA] divide-y divide-[#E5E5EA]">
        {platforms.map((p) => (
          <div
            key={p.id}
            className="flex items-center justify-between px-5 py-3.5 bg-white"
          >
            <span className="text-[15px] font-medium text-[#1C1C1E]">
              {p.name}
            </span>
            <button
              type="button"
              aria-label={`Delete ${p.name}`}
              onClick={() => setPendingDelete(p)}
              className="text-[#FF3B30] flex items-center justify-center w-8 h-8 rounded-full hover:bg-[#F4F7F9]"
            >
              <X size={18} />
            </button>
          </div>
        ))}
        <form
          onSubmit={handleAdd}
          className="flex items-center gap-3 px-5 py-3 bg-[#F4F7F9]"
        >
          <input
            type="text"
            value={newPlatform}
            onChange={(e) => setNewPlatform(e.target.value)}
            placeholder="Add new platform..."
            aria-label="New platform name"
            className="flex-1 bg-transparent border-none text-[15px] font-medium focus:ring-0 outline-none py-1"
          />
          <button
            type="submit"
            className="font-medium text-[15px]"
            style={{ color: BRAND_PRIMARY }}
          >
            Add
          </button>
        </form>
      </div>

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        title="Delete Platform"
        message={CASCADE_WARNING}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export default PlatformList;
