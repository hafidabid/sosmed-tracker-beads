import * as React from 'react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/components/ui/toast';
import { GOALS } from '@/lib/constants';
import { useAddIdea, useUpdateIdea } from '@/features/data/hooks/useIdeas';
import { usePlatforms } from '@/features/data/hooks/usePlatforms';
import { useAddPlannerPost } from '@/features/data/hooks/usePlannerPosts';
import { resolvePlatformId } from '@/features/data/queries/plannerPosts';
import type { Idea } from '@/features/data/queries/ideas';

/** Sentinel option value for the "Multiple" platform (maps to platform_id null). */
const MULTIPLE = '__multiple__';

/** Today as a `YYYY-MM-DD` string for the default plan date. */
function todayISO(): string {
  return new Date().toISOString().split('T')[0];
}

export interface IdeaModalProps {
  /** When set, the modal is in edit mode for this idea; otherwise create mode. */
  idea?: Idea | null;
  open: boolean;
  onClose: () => void;
}

/**
 * Add/edit an idea. On CREATE only, an optional "Push to Content Planner" block
 * reveals a plan date + goal and, when checked, also creates a planner post.
 * Reproduces the prototype `IdeasBank` modal (docs/prototype.html ~1674-1734).
 */
export function IdeaModal({ idea, open, onClose }: IdeaModalProps) {
  const { showToast } = useToast();
  const platformsQuery = usePlatforms();
  const platforms = React.useMemo(
    () => platformsQuery.data ?? [],
    [platformsQuery.data]
  );

  const addIdea = useAddIdea();
  const updateIdea = useUpdateIdea();
  const addPlannerPost = useAddPlannerPost();

  const isEdit = Boolean(idea);

  const [theme, setTheme] = React.useState('');
  /** Holds a platform id, or the MULTIPLE sentinel. */
  const [platformValue, setPlatformValue] = React.useState<string>(MULTIPLE);
  const [referenceUrl, setReferenceUrl] = React.useState('');
  const [notes, setNotes] = React.useState('');
  const [pushToPlanner, setPushToPlanner] = React.useState(false);
  const [planDate, setPlanDate] = React.useState(todayISO);
  const [planGoal, setPlanGoal] = React.useState<string>('Awareness');

  // Seed the form whenever the modal opens (or the target idea changes).
  React.useEffect(() => {
    if (!open) return;
    setTheme(idea?.theme ?? '');
    setPlatformValue(idea?.platform_id ?? MULTIPLE);
    setReferenceUrl(idea?.reference_url ?? '');
    setNotes(idea?.notes ?? '');
    setPushToPlanner(false);
    setPlanDate(todayISO());
    setPlanGoal('Awareness');
  }, [open, idea]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = theme.trim();
    if (!trimmed) return; // empty theme is rejected (no mutation)

    const platform_id = platformValue === MULTIPLE ? null : platformValue;
    const reference_url = referenceUrl.trim() ? referenceUrl.trim() : null;
    const cleanNotes = notes.trim() ? notes.trim() : null;

    if (isEdit && idea) {
      await updateIdea.mutateAsync({
        id: idea.id,
        patch: { theme: trimmed, platform_id, reference_url, notes: cleanNotes },
      });
      showToast('Idea changes saved');
    } else {
      await addIdea.mutateAsync({
        theme: trimmed,
        platform_id,
        reference_url,
        notes: cleanNotes,
      });

      if (pushToPlanner) {
        // planner_posts.platform_id is NOT NULL: resolve "Multiple" → first platform.
        await addPlannerPost.mutateAsync({
          platform_id: resolvePlatformId(platform_id, platforms),
          post_date: planDate,
          theme: trimmed,
          reference_url,
          notes: cleanNotes,
          goal: planGoal,
          status: 'Planned',
        });
      }
      showToast('New idea added');
    }

    onClose();
  };

  const labelCls =
    'block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider';
  const fieldCls =
    'w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] text-[#1C1C1E] outline-none focus:ring-2 focus:ring-brand/30';

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-5 sm:p-6 border-b border-[#E5E5EA]">
          <DialogTitle>{isEdit ? 'Edit Idea' : 'New Idea'}</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 space-y-5 max-h-[70vh] overflow-y-auto"
        >
          <div>
            <label htmlFor="idea-theme" className={labelCls}>
              Content Idea
            </label>
            <input
              id="idea-theme"
              autoFocus
              type="text"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className={fieldCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="idea-platform" className={labelCls}>
                Platform
              </label>
              <select
                id="idea-platform"
                value={platformValue}
                onChange={(e) => setPlatformValue(e.target.value)}
                className={`${fieldCls} appearance-none cursor-pointer`}
              >
                <option value={MULTIPLE}>Multiple</option>
                {platforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="idea-reference" className={labelCls}>
                Reference Link
              </label>
              <input
                id="idea-reference"
                type="url"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://..."
                className={fieldCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor="idea-notes" className={labelCls}>
              Notes
            </label>
            <textarea
              id="idea-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={fieldCls}
            />
          </div>

          {!isEdit && (
            <div className="bg-[#F4F7F9] p-4 rounded-xl border border-[#E5E5EA]">
              <label className="flex items-center gap-3 cursor-pointer">
                <Checkbox
                  checked={pushToPlanner}
                  onCheckedChange={(c) => setPushToPlanner(c === true)}
                  aria-label="Push to Content Planner"
                />
                <span className="font-medium text-[#1C1C1E] text-[14px]">
                  Push to Content Planner
                </span>
              </label>

              {pushToPlanner && (
                <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-[#E5E5EA]">
                  <div>
                    <label htmlFor="idea-plan-date" className={labelCls}>
                      Plan Date
                    </label>
                    <input
                      id="idea-plan-date"
                      type="date"
                      value={planDate}
                      onChange={(e) => setPlanDate(e.target.value)}
                      className="w-full bg-white border border-[#E5E5EA] rounded-lg p-2.5 text-[14px] text-[#1C1C1E] outline-none focus:ring-2 focus:ring-brand/30"
                    />
                  </div>
                  <div>
                    <label htmlFor="idea-plan-goal" className={labelCls}>
                      Goal
                    </label>
                    <select
                      id="idea-plan-goal"
                      value={planGoal}
                      onChange={(e) => setPlanGoal(e.target.value)}
                      className="w-full bg-white border border-[#E5E5EA] rounded-lg p-2.5 text-[14px] text-[#1C1C1E] outline-none appearance-none cursor-pointer focus:ring-2 focus:ring-brand/30"
                    >
                      {GOALS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              className="w-full py-3.5 bg-brand hover:bg-brand-hover text-white text-[15px] font-medium rounded-xl transition-colors"
            >
              {isEdit ? 'Save Changes' : 'Save Idea'}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default IdeaModal;
