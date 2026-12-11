// src/components/tulist/TulistBlockDndWrapper.tsx
import React from 'react';
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Plus,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Maximize2,
} from 'lucide-react';

export type FlexcardAlign = 'full' | 'left' | 'center' | 'right';

export interface DocSectionItem {
  id: string;
  label: string;
  html: string;
  align?: FlexcardAlign;
}

interface SortableSectionRowProps {
  item: DocSectionItem;
  isActive: boolean;
  onSelect: () => void;
  onAlignChange: (id: string, align: FlexcardAlign) => void;
  children: React.ReactNode;
}

const ALIGN_CLASSES: Record<FlexcardAlign, string> = {
  full: 'w-full mr-auto ml-0',
  left: 'w-[62%] mr-auto ml-0 border-l-2 border-sky-400/70',
  center: 'w-[72%] mx-auto border-x border-dashed border-sky-300/80',
  right: 'w-[62%] ml-auto mr-0 border-r-2 border-sky-400/70',
};

function SortableSectionRow({
  item,
  isActive,
  onSelect,
  onAlignChange,
  children,
}: SortableSectionRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });

  const currentAlign: FlexcardAlign = item.align ?? 'full';

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.78 : 1,
    zIndex: isDragging ? 20 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      //onClick={onSelect}
      className={`group relative rounded-xl transition-all ${ALIGN_CLASSES[currentAlign]} ${
        isActive ? 'ring-1 ring-sky-400/60 bg-sky-50/20' : 'hover:bg-slate-50/50'
      }`}
    >
      {/* Snap guide line saat flexcard aktif */}
      {isActive && currentAlign !== 'full' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 -bottom-2 left-0 right-0 rounded-xl border border-dashed border-sky-300/70"
        />
      )}

      {/* Left Drag & Insert Handle (+ ⋮⋮) */}
      <div className="hidden md:flex items-center gap-0.5 absolute -left-11 top-2 text-slate-400 opacity-50 group-hover:opacity-100 transition">
        <button
          type="button"
          title="Tambah blok baru"
          className="p-0.5 rounded hover:bg-slate-200/70 hover:text-slate-700"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={`Geser blok: ${item.label}`}
          {...attributes}
          {...listeners}
          className="p-0.5 rounded cursor-grab active:cursor-grabbing hover:bg-slate-200/70 hover:text-slate-700"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Snap / Alignment Controls di pojok kanan atas flexcard */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex items-center justify-between px-3 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400 ${
          isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        } transition-opacity`}
      >
        <span>
          {item.label} • Snap: {currentAlign.toUpperCase()}
        </span>
        <div className="flex items-center gap-0.5 bg-white/90 border border-slate-200/80 rounded-md p-0.5">
          <button
            type="button"
            title="Snap Rata Kiri"
            onClick={() => onAlignChange(item.id, 'left')}
            className={`p-1 rounded ${
              currentAlign === 'left' ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <AlignLeft className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Snap Tengah"
            onClick={() => onAlignChange(item.id, 'center')}
            className={`p-1 rounded ${
              currentAlign === 'center' ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <AlignCenter className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Snap Rata Kanan"
            onClick={() => onAlignChange(item.id, 'right')}
            className={`p-1 rounded ${
              currentAlign === 'right' ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <AlignRight className="w-3 h-3" />
          </button>
          <button
            type="button"
            title="Snap Lebar Penuh"
            onClick={() => onAlignChange(item.id, 'full')}
            className={`p-1 rounded ${
              currentAlign === 'full' ? 'bg-sky-100 text-sky-700' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            <Maximize2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {children}
    </div>
  );
}

interface TulistBlockDndWrapperProps {
  sections: DocSectionItem[];
  activeId: string;
  onSelectSection: (id: string) => void;
  onAlignChange: (id: string, align: FlexcardAlign) => void;
  onReorder: (nextSections: DocSectionItem[]) => void;
  renderSectionContent: (item: DocSectionItem) => React.ReactNode;
}

export function TulistBlockDndWrapper({
  sections,
  activeId,
  onSelectSection,
  onAlignChange,
  onReorder,
  renderSectionContent,
}: TulistBlockDndWrapperProps) {
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onReorder(arrayMove(sections, oldIndex, newIndex));
    }
  };

  return (
    <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-3">
          {sections.map((item) => (
            <SortableSectionRow
              key={item.id}
              item={item}
              isActive={item.id === activeId}
              onSelect={() => onSelectSection(item.id)}
              onAlignChange={onAlignChange}
            >
              {renderSectionContent(item)}
            </SortableSectionRow>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}