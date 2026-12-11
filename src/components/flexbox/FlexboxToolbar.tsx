// src/components/flexbox/FlexboxToolbar.tsx
import React from 'react';
import { PlusSquare, Magnet } from 'lucide-react';
import type { FlexcardAlign } from '../tulist/TulistBlockDndWrapper';

interface FlexboxToolbarProps {
  autoAddFlexcard: boolean;
  onToggleAutoAdd: () => void;
  onSnapAll: () => void;
  activeAlign: FlexcardAlign;
}

export function FlexboxToolbar({
  autoAddFlexcard,
  onToggleAutoAdd,
  onSnapAll,
  activeAlign,
}: FlexboxToolbarProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onToggleAutoAdd}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-medium transition ${
          autoAddFlexcard
            ? 'bg-teal-50/90 border-teal-200 text-teal-700'
            : 'bg-slate-50 border-slate-200 text-slate-500'
        }`}
      >
        <PlusSquare className="w-3 h-3" />
        Auto-add Flexcard: {autoAddFlexcard ? 'ON' : 'OFF'}
      </button>

      <button
        type="button"
        onClick={onSnapAll}
        title="Ratakan semua flexcard sesuai snap blok aktif"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-sky-50/90 border-sky-200 text-sky-700 text-[11px] font-medium hover:bg-sky-100 transition"
      >
        <Magnet className="w-3 h-3" />
        Snap Semua ({activeAlign})
      </button>
    </div>
  );
}