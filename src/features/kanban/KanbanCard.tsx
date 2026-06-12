import { useDraggable } from '@dnd-kit/core';
import { Edit2 } from 'lucide-react';
import { getPlatformStyle } from '@/lib/platform-style';
import type { ActiveType } from './useKanbanDrop';

export interface KanbanCardProps {
  /** Draggable id — `idea-<id>` or `planner-<id>` (unique across columns). */
  dragId: string;
  /** Card kind, carried in dnd-kit `data` so the drop wiring can branch. */
  type: ActiveType;
  /** The underlying entity id (idea id or planner-post id). */
  entityId: string;
  /** Display platform name. */
  platformName: string;
  /** Card title (idea theme or post theme). */
  title: string;
  /** Short date label, e.g. "14 Mar" (planner cards only). */
  dateLabel?: string;
  /** Goal badge text (planner cards only). */
  goal?: string;
  /** Open the edit modal for this card. */
  onEdit: () => void;
}

/**
 * One draggable Kanban card. Reproduces the prototype card (docs/prototype.html
 * ~1044-1069): white rounded card, platform icon + name, theme, and either a
 * date + goal badge (planner) or the "💡 Idea Bank" tag (idea). Clicking opens
 * the edit modal. Drag is handled by dnd-kit's `useDraggable`.
 */
export function KanbanCard({
  dragId,
  type,
  entityId,
  platformName,
  title,
  dateLabel,
  goal,
  onEdit,
}: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({ id: dragId, data: { type, id: entityId } });

  const style = getPlatformStyle(platformName);
  const Icon = style.icon;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onEdit}
      style={
        transform
          ? {
              transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
            }
          : undefined
      }
      className={`bg-white p-4 rounded-[16px] shadow-sm border border-[#E5E5EA]/50 cursor-pointer active:cursor-grabbing hover:border-[#0B4A7B]/30 hover:shadow-md transition-all group relative ${
        isDragging ? 'opacity-50 z-50' : ''
      }`}
    >
      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity bg-white rounded-md p-1 shadow-sm border border-[#E5E5EA] text-[#8E8E93]">
        <Edit2 size={14} />
      </div>
      <div className="flex items-center gap-2 text-[12px] font-medium text-[#8E8E93] mb-2">
        <Icon size={14} style={{ color: style.color }} />
        <span>{platformName}</span>
      </div>
      <p className="font-medium text-[#1C1C1E] text-[14px] leading-snug mb-3 pr-4">
        {title}
      </p>
      {type === 'planner' ? (
        <div className="flex justify-between items-center">
          <span className="text-[12px] font-medium text-[#8E8E93]">
            {dateLabel}
          </span>
          {goal && (
            <span className="bg-[#F4F7F9] text-[#3A3A3C] px-2 py-1 rounded-md text-[10px] font-medium uppercase tracking-wider">
              {goal}
            </span>
          )}
        </div>
      ) : (
        <div className="text-[10px] text-[#FF9500] font-medium uppercase tracking-wider">
          💡 Idea Bank
        </div>
      )}
    </div>
  );
}

export default KanbanCard;
