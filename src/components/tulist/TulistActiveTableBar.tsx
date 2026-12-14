// src/components/tulist/TulistActiveTableBar.tsx
import React, { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Plus,
  Minus,
  Columns,
  Rows,
  Table as TableIcon,
  Trash2,
} from 'lucide-react';

interface TulistActiveTableBarProps {
  editor: Editor | null;
}

export function TulistActiveTableBar({ editor }: TulistActiveTableBarProps) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const refresh = () => {
      if (!editor.isDestroyed) {
        setTick((t) => t + 1);
      }
    };
    editor.on('selectionUpdate', refresh);
    editor.on('update', refresh);
    return () => {
      editor.off('selectionUpdate', refresh);
      editor.off('update', refresh);
    };
  }, [editor]);

  if (!editor || editor.isDestroyed || !editor.isActive('table')) {
    return null;
  }

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
      className="mb-3 flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs shadow-lg border border-slate-700/80"
    >
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold text-[11px]">
        <TableIcon className="w-3 h-3" />
        <span>Tabel Aktif</span>
      </span>

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().addRowAfter().run()}
        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
      >
        <Rows className="w-3 h-3" />
        <Plus className="w-3 h-3" />
        <span>Baris</span>
      </button>

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().deleteRow().run()}
        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
      >
        <Rows className="w-3 h-3" />
        <Minus className="w-3 h-3" />
        <span>Baris</span>
      </button>

      <span className="h-4 w-px bg-slate-700" />

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().addColumnAfter().run()}
        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
      >
        <Columns className="w-3 h-3" />
        <Plus className="w-3 h-3" />
        <span>Kolom</span>
      </button>

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().deleteColumn().run()}
        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
      >
        <Columns className="w-3 h-3" />
        <Minus className="w-3 h-3" />
        <span>Kolom</span>
      </button>

      <span className="h-4 w-px bg-slate-700" />

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().toggleHeaderRow().run()}
        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
      >
        Header
      </button>

      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => editor.chain().focus().deleteTable().run()}
        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300"
      >
        <Trash2 className="w-3 h-3" />
        <span>Hapus Tabel</span>
      </button>
    </div>
  );
}