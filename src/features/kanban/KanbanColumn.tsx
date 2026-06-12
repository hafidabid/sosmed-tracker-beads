import * as React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Plus } from 'lucide-react';
import type { KanbanColumn as KanbanColumnName } from '@/lib/constants';

export interface KanbanColumnProps {
  /** Column name — also the droppable id the drop wiring reads. */
  column: KanbanColumnName;
  /** Card count shown in the header pill. */
  count: number;
  /** Add a new task into this column (opens the modal pre-set to this column). */
  onAdd: () => void;
  /** The column's cards (KanbanCard nodes). */
  children: React.ReactNode;
}

/**
 * A droppable Kanban column. Reproduces the prototype column track
 * (docs/prototype.html ~1028-1078): grey rounded track, header with title +
 * count pill, scrollable card list, and a "New Task" add button at the bottom.
 * Drop targeting is handled by dnd-kit's `useDroppable` (id = column name).
 */
export function KanbanColumn({
  column,
  count,
  onAdd,
  children,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column });

  return (
    <div
      ref={setNodeRef}
      data-column={column}
      className={`w-[300px] bg-[#E5E5EA]/40 rounded-[20px] flex flex-col max-h-full snap-start border transition-colors ${
        isOver ? 'border-[#0B4A7B]/50 bg-[#EBF3FA]/60' : 'border-[#E5E5EA]'
      }`}
    >
      <div className="px-5 py-4 font-medium text-[#1C1C1E] flex justify-between items-center">
        <span className="text-[16px] font-semibold">{column}</span>
        <span className="bg-[#D1D1D6] text-[#1C1C1E] px-2 py-0.5 rounded-full text-[12px] font-medium">
          {count}
        </span>
      </div>

      <div className="px-3 pb-3 flex-1 overflow-y-auto flex flex-col gap-3 min-h-[150px] custom-scrollbar">
        {children}

        <button
          type="button"
          onClick={onAdd}
          className="w-full py-3 text-[14px] font-medium rounded-[16px] transition-colors flex items-center justify-center gap-1.5 mt-1 bg-white text-[#0B4A7B] border border-[#E5E5EA] shadow-sm hover:bg-[#EBF3FA]"
        >
          <Plus size={18} /> New Task
        </button>
      </div>
    </div>
  );
}

export default KanbanColumn;
