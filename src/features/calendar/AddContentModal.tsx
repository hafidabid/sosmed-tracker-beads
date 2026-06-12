import * as React from 'react';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { GOALS, KANBAN_COLUMNS } from '@/lib/constants';
import { usePlatforms } from '@/features/data/hooks/usePlatforms';
import { useAddPlannerPost } from '@/features/data/hooks/usePlannerPosts';

/** The four real planner statuses — `Idea` is the ideas table, not a status. */
const STATUSES = KANBAN_COLUMNS.filter((c) => c !== 'Idea');

export interface AddContentModalProps {
  open: boolean;
  /** Pre-selected `YYYY-MM-DD` for the date field (the day the "+" was on). */
  initialDate: string;
  onClose: () => void;
}

/**
 * Modal form to add a planner post on a chosen date. Saving calls
 * `useAddPlannerPost` (which derives `post_month`) and toasts.
 *
 * Reproduces the prototype `Calendar` "Add to Calendar" modal
 * (docs/prototype.html ~1540).
 */
export function AddContentModal({
  open,
  initialDate,
  onClose,
}: AddContentModalProps) {
  const { showToast } = useToast();
  const platformsQuery = usePlatforms();
  const platforms = React.useMemo(
    () => platformsQuery.data ?? [],
    [platformsQuery.data]
  );
  const addPost = useAddPlannerPost();

  const [date, setDate] = React.useState(initialDate);
  const [theme, setTheme] = React.useState('');
  const [platformId, setPlatformId] = React.useState('');
  const [goal, setGoal] = React.useState<string>('Awareness');
  const [status, setStatus] = React.useState<string>('Planned');

  // Re-seed the form each time the modal opens (or its target date changes).
  React.useEffect(() => {
    if (!open) return;
    setDate(initialDate);
    setTheme('');
    setGoal('Awareness');
    setStatus('Planned');
    setPlatformId((prev) => prev || platforms[0]?.id || '');
  }, [open, initialDate, platforms]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = theme.trim();
    if (!trimmed || !date) return; // theme + date are required
    if (!platformId) {
      showToast('Add a platform in Settings first');
      return;
    }

    await addPost.mutateAsync({
      platform_id: platformId,
      post_date: date,
      theme: trimmed,
      reference_url: '',
      notes: '',
      goal,
      status,
    });

    showToast('Content added to Calendar');
    onClose();
  };

  const labelCls =
    'block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider';
  const fieldCls =
    'w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] text-[#1C1C1E] outline-none focus:ring-2 focus:ring-brand/30';

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-5 sm:p-6 border-b border-[#E5E5EA]">
          <DialogTitle>Add to Calendar</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 space-y-5 max-h-[70vh] overflow-y-auto"
        >
          <div>
            <label htmlFor="cal-date" className={labelCls}>
              Date
            </label>
            <input
              id="cal-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={fieldCls}
            />
          </div>

          <div>
            <label htmlFor="cal-theme" className={labelCls}>
              Theme
            </label>
            <input
              id="cal-theme"
              autoFocus
              type="text"
              required
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="Theme..."
              className={fieldCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="cal-platform" className={labelCls}>
                Platform
              </label>
              <select
                id="cal-platform"
                value={platformId}
                onChange={(e) => setPlatformId(e.target.value)}
                className={`${fieldCls} appearance-none cursor-pointer`}
              >
                {platforms.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="cal-status" className={labelCls}>
                Status
              </label>
              <select
                id="cal-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className={`${fieldCls} appearance-none cursor-pointer`}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cal-goal" className={labelCls}>
              Goal
            </label>
            <select
              id="cal-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className={`${fieldCls} appearance-none cursor-pointer`}
            >
              {GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              className="w-full py-3.5 bg-brand hover:bg-brand-hover text-white text-[15px] font-medium rounded-xl transition-colors"
            >
              Add Content
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddContentModal;
