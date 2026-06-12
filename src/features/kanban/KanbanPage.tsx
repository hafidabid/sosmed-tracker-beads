/**
 * KanbanPage — the drag-and-drop content board (Unit U10).
 *
 * Columns are `KANBAN_COLUMNS`: the `Idea` column is backed by `useIdeas`; the
 * four status columns (`Planned | In Progress | On Hold | Publish`) are
 * `planner_posts` grouped by `status` and filtered to the selected year/month
 * from the filter store. Reproduces the prototype `KanbanBoard`
 * (docs/prototype.html ~880-1145) on the production data layer.
 *
 * Drag transitions (see `useKanbanDrop`):
 *   - Idea → status column  = PROMOTE (create post + delete idea)
 *   - planner → Idea column = DEMOTE (create idea + delete post)
 *   - planner → other status = MOVE (update status)
 *
 * Add/edit happen in a single modal. dnd-kit drives the drag; the drop wiring is
 * the pure-decision `resolveDrop` + the `useKanbanDrop` hook.
 */
import * as React from 'react';
import { DndContext, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { Plus, Trash2, X } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { useFilterStore } from '@/stores/filterStore';
import {
  KANBAN_COLUMNS,
  MONTHS,
  YEARS,
  GOALS,
  type KanbanColumn as KanbanColumnName,
} from '@/lib/constants';
import { useIdeas, useAddIdea, useUpdateIdea, useDeleteIdea } from '@/features/data/hooks/useIdeas';
import {
  usePlannerPosts,
  useAddPlannerPost,
  useUpdatePlannerPost,
  useDeletePlannerPost,
} from '@/features/data/hooks/usePlannerPosts';
import { usePlatforms } from '@/features/data/hooks/usePlatforms';
import { resolvePlatformId } from '@/features/data/queries/plannerPosts';
import type { PlannerPost } from '@/features/data/queries/plannerPosts';
import type { Idea } from '@/features/data/queries/ideas';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCard } from './KanbanCard';
import { useKanbanDrop } from './useKanbanDrop';

/** Months up to and including the current month — the "Year-To-Date" window. */
const CURRENT_MONTH_INDEX = new Date().getMonth();
const YTD_MONTHS: readonly string[] = MONTHS.slice(0, CURRENT_MONTH_INDEX + 1);

const SELECT_CLASS =
  'bg-white border border-[#E5E5EA] shadow-sm rounded-xl px-4 py-2.5 text-[14px] font-medium text-[#0B4A7B] outline-none cursor-pointer';

/** Sentinel option value for the "Multiple" platform (maps to platform_id null). */
const MULTIPLE = '__multiple__';

/**
 * Filter planner posts to the selected year/month. Exported for unit tests
 * (pure given posts + year + month). Mirrors the prototype `getItemsForColumn`
 * year/month rules.
 */
export function filterPostsByPeriod(
  posts: PlannerPost[],
  year: string,
  month: string
): PlannerPost[] {
  return posts.filter((p) => {
    const postYear = String(p.post_date ?? '').split('-')[0];
    if (postYear !== String(year)) return false;
    if (month === 'Full Year') return true;
    if (month === 'Year-To-Date (YTD)') return YTD_MONTHS.includes(p.post_month);
    return p.post_month === month;
  });
}

/** Short "14 Mar" label for a planner card (UTC parse, no TZ drift). */
function dateLabel(postDate: string, postMonth: string): string {
  const day = Number(String(postDate).split('-')[2] ?? '');
  const mon = postMonth.substring(0, 3);
  return Number.isNaN(day) ? mon : `${day} ${mon}`;
}

/** What the modal is editing: an idea, a planner post, or nothing (create). */
type EditingItem =
  | { type: 'idea'; entity: Idea }
  | { type: 'planner'; entity: PlannerPost }
  | null;

export function KanbanPage() {
  const { year, month, setYear, setMonth } = useFilterStore();
  const { showToast } = useToast();

  const ideasQuery = useIdeas();
  const postsQuery = usePlannerPosts();
  const platformsQuery = usePlatforms();

  const ideas = React.useMemo(() => ideasQuery.data ?? [], [ideasQuery.data]);
  const posts = React.useMemo(() => postsQuery.data ?? [], [postsQuery.data]);
  const platforms = React.useMemo(
    () => platformsQuery.data ?? [],
    [platformsQuery.data]
  );

  const addIdea = useAddIdea();
  const updateIdea = useUpdateIdea();
  const deleteIdea = useDeleteIdea();
  const addPost = useAddPlannerPost();
  const updatePost = useUpdatePlannerPost();
  const deletePost = useDeletePlannerPost();

  const { onDragEnd } = useKanbanDrop({ ideas, posts, platforms, year, month });

  // A small drag threshold so a click still opens the edit modal.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const periodPosts = React.useMemo(
    () => filterPostsByPeriod(posts, year, month),
    [posts, year, month]
  );

  /** Cards for a column: the Idea column shows ideas, status columns show posts. */
  const itemsForColumn = React.useCallback(
    (column: KanbanColumnName) => {
      if (column === 'Idea') {
        return { ideas, posts: [] as PlannerPost[] };
      }
      return {
        ideas: [] as Idea[],
        posts: periodPosts.filter((p) => p.status === column),
      };
    },
    [ideas, periodPosts]
  );

  const platformName = React.useCallback(
    (platformId: string | null): string => {
      if (platformId === null) return 'Multiple';
      return platforms.find((p) => p.id === platformId)?.name ?? 'Multiple';
    },
    [platforms]
  );

  // ---- Modal state -------------------------------------------------------
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<EditingItem>(null);
  const [formTheme, setFormTheme] = React.useState('');
  const [formPlatform, setFormPlatform] = React.useState<string>(MULTIPLE);
  const [formDate, setFormDate] = React.useState('');
  const [formGoal, setFormGoal] = React.useState<string>('Awareness');
  const [formStatus, setFormStatus] = React.useState<KanbanColumnName>('Planned');

  const defaultDate = React.useCallback((): string => {
    const monthToUse =
      month === 'Full Year' || month === 'Year-To-Date (YTD)'
        ? MONTHS[CURRENT_MONTH_INDEX]
        : (month as (typeof MONTHS)[number]);
    const monthNum = String(MONTHS.indexOf(monthToUse) + 1).padStart(2, '0');
    return `${year}-${monthNum}-01`;
  }, [month, year]);

  const openAddModal = (column: KanbanColumnName) => {
    setEditing(null);
    setFormTheme('');
    setFormPlatform(platforms[0]?.id ?? MULTIPLE);
    setFormDate(defaultDate());
    setFormGoal('Awareness');
    setFormStatus(column);
    setModalOpen(true);
  };

  const openEditIdea = (idea: Idea) => {
    setEditing({ type: 'idea', entity: idea });
    setFormTheme(idea.theme);
    setFormPlatform(idea.platform_id ?? MULTIPLE);
    setFormDate('');
    setFormGoal('Awareness');
    setFormStatus('Idea');
    setModalOpen(true);
  };

  const openEditPost = (post: PlannerPost) => {
    setEditing({ type: 'planner', entity: post });
    setFormTheme(post.theme);
    setFormPlatform(post.platform_id);
    setFormDate(post.post_date);
    setFormGoal(post.goal);
    setFormStatus(post.status as KanbanColumnName);
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  const handleDelete = async () => {
    if (!editing) return;
    if (editing.type === 'idea') {
      await deleteIdea.mutateAsync(editing.entity.id);
    } else {
      await deletePost.mutateAsync(editing.entity.id);
    }
    closeModal();
    showToast('Task deleted');
  };

  const platformIdFromForm = (): string | null =>
    formPlatform === MULTIPLE ? null : formPlatform;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const theme = formTheme.trim();
    if (!theme) return;

    const platform_id = platformIdFromForm();
    const toIdea = formStatus === 'Idea';

    if (editing) {
      if (editing.type === 'idea' && toIdea) {
        await updateIdea.mutateAsync({
          id: editing.entity.id,
          patch: { theme, platform_id },
        });
      } else if (editing.type === 'planner' && !toIdea) {
        await updatePost.mutateAsync({
          id: editing.entity.id,
          patch: {
            theme,
            platform_id: resolvePlatformId(platform_id, platforms),
            post_date: formDate,
            goal: formGoal,
            status: formStatus,
          },
        });
      } else if (editing.type === 'idea' && !toIdea) {
        // Idea edited into a status: become a planner post.
        await addPost.mutateAsync({
          platform_id: resolvePlatformId(platform_id, platforms),
          post_date: formDate,
          theme,
          goal: formGoal,
          status: formStatus,
        });
        await deleteIdea.mutateAsync(editing.entity.id);
      } else if (editing.type === 'planner' && toIdea) {
        // Planner edited into Idea: become an idea.
        await addIdea.mutateAsync({
          theme,
          platform_id,
          reference_url: editing.entity.reference_url,
          notes: editing.entity.notes,
        });
        await deletePost.mutateAsync(editing.entity.id);
      }
      showToast('Changes saved');
    } else if (toIdea) {
      await addIdea.mutateAsync({
        theme,
        platform_id,
        reference_url: null,
        notes: null,
      });
      showToast('Task added');
    } else {
      await addPost.mutateAsync({
        platform_id: resolvePlatformId(platform_id, platforms),
        post_date: formDate,
        theme,
        goal: formGoal,
        status: formStatus,
      });
      showToast('Task added');
    }

    closeModal();
  };

  const labelCls =
    'block text-[12px] font-medium text-[#8E8E93] mb-1.5 uppercase tracking-wider';
  const fieldCls =
    'w-full bg-[#F4F7F9] border-none rounded-xl p-3.5 text-[15px] text-[#1C1C1E] outline-none';

  return (
    <div className="space-y-6 h-full flex flex-col relative pb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <select
            aria-label="Month filter"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className={SELECT_CLASS}
          >
            <option value="Full Year">Full Year</option>
            <option value="Year-To-Date (YTD)">Year-To-Date (YTD)</option>
            {MONTHS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            aria-label="Year filter"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={SELECT_CLASS}
          >
            {YEARS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="flex-1 overflow-x-auto overflow-y-hidden snap-x pb-4 custom-scrollbar">
          <div className="flex gap-4 h-full min-w-max items-start">
            {KANBAN_COLUMNS.map((column) => {
              const { ideas: colIdeas, posts: colPosts } =
                itemsForColumn(column);
              const count = colIdeas.length + colPosts.length;
              return (
                <KanbanColumn
                  key={column}
                  column={column}
                  count={count}
                  onAdd={() => openAddModal(column)}
                >
                  {colIdeas.map((idea) => (
                    <KanbanCard
                      key={`idea-${idea.id}`}
                      dragId={`idea-${idea.id}`}
                      type="idea"
                      entityId={idea.id}
                      platformName={platformName(idea.platform_id)}
                      title={idea.theme}
                      onEdit={() => openEditIdea(idea)}
                    />
                  ))}
                  {colPosts.map((post) => (
                    <KanbanCard
                      key={`planner-${post.id}`}
                      dragId={`planner-${post.id}`}
                      type="planner"
                      entityId={post.id}
                      platformName={platformName(post.platform_id)}
                      title={post.theme}
                      dateLabel={dateLabel(post.post_date, post.post_month)}
                      goal={post.goal}
                      onEdit={() => openEditPost(post)}
                    />
                  ))}
                </KanbanColumn>
              );
            })}
          </div>
        </div>
      </DndContext>

      {/* Mobile FAB — adds an idea to the Idea column. */}
      <button
        type="button"
        aria-label="New Task"
        onClick={() => openAddModal('Idea')}
        className="md:hidden fixed bottom-[76px] right-4 w-14 h-14 rounded-full shadow-[0_4px_12px_rgba(11,74,123,0.3)] flex items-center justify-center text-white z-40 transition-transform active:scale-95 bg-[#0B4A7B]"
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>

      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={closeModal}
          />
          <div className="bg-white w-full sm:max-w-md rounded-t-[32px] sm:rounded-[24px] relative z-10 flex flex-col overflow-hidden max-h-[85vh] sm:max-h-[90vh] shadow-2xl animate-in slide-in-from-bottom-10 sm:zoom-in-95 duration-200">
            <div className="flex justify-between items-center p-5 sm:p-6 border-b border-[#E5E5EA]">
              <h3 className="text-[18px] font-semibold tracking-tight text-[#000000]">
                {editing ? 'Edit Task' : `New to ${formStatus}`}
              </h3>
              <div className="flex items-center gap-2">
                {editing && (
                  <button
                    type="button"
                    aria-label="Delete task"
                    onClick={handleDelete}
                    className="w-8 h-8 bg-[#FFECEB] rounded-full flex items-center justify-center text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close"
                  onClick={closeModal}
                  className="w-8 h-8 bg-[#F4F7F9] rounded-full flex items-center justify-center text-[#8E8E93] hover:bg-[#E5E5EA]"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <form
              id="kanbanForm"
              onSubmit={handleSave}
              className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5 custom-scrollbar"
            >
              <div>
                <label htmlFor="kanban-theme" className={labelCls}>
                  Content Theme
                </label>
                <input
                  id="kanban-theme"
                  required
                  autoFocus
                  type="text"
                  value={formTheme}
                  onChange={(e) => setFormTheme(e.target.value)}
                  className={fieldCls}
                  placeholder="What's the post about?"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="kanban-platform" className={labelCls}>
                    Platform
                  </label>
                  <select
                    id="kanban-platform"
                    value={formPlatform}
                    onChange={(e) => setFormPlatform(e.target.value)}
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
                  <label htmlFor="kanban-date" className={labelCls}>
                    Target Date
                  </label>
                  <input
                    id="kanban-date"
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className={fieldCls}
                    required={formStatus !== 'Idea'}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="kanban-goal" className={labelCls}>
                  Goal
                </label>
                <select
                  id="kanban-goal"
                  value={formGoal}
                  onChange={(e) => setFormGoal(e.target.value)}
                  className={`${fieldCls} appearance-none cursor-pointer`}
                >
                  {GOALS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="kanban-status" className={labelCls}>
                  Status
                </label>
                <select
                  id="kanban-status"
                  value={formStatus}
                  onChange={(e) =>
                    setFormStatus(e.target.value as KanbanColumnName)
                  }
                  className={`${fieldCls} appearance-none cursor-pointer`}
                >
                  {KANBAN_COLUMNS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </form>

            <div className="p-5 sm:p-6 bg-white border-t border-[#E5E5EA] pb-8 sm:pb-6">
              <button
                type="submit"
                form="kanbanForm"
                className="w-full py-3.5 text-white text-[15px] font-semibold rounded-xl transition-colors bg-[#0B4A7B]"
              >
                {editing ? 'Save Changes' : 'Save Task'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default KanbanPage;
