import React, { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { ChevronDown, List } from 'lucide-react';
import type { BulletStyleType } from '../../editor/mainEditorExtensions';

interface TulistBulletMenuProps {
  editor: Editor | null;
}

const BULLET_ITEMS: { style: BulletStyleType; label: string }[] = [
  { style: 'disc', label: 'Dot Hitam' },
  { style: 'circle', label: 'Circle' },
  { style: 'square', label: 'Square' },
];

export function TulistBulletMenu({ editor }: TulistBulletMenuProps) {
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const refresh = () => {
      if (!editor.isDestroyed) setTick((t) => t + 1);
    };
    editor.on('selectionUpdate', refresh);
    editor.on('transaction', refresh);
    return () => {
      editor.off('selectionUpdate', refresh);
      editor.off('transaction', refresh);
    };
  }, [editor]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  if (!editor || editor.isDestroyed) return null;

  const isBulletActive = !editor.isActive('taskList') && editor.isActive('bulletList');
  const rawStyle = editor.getAttributes('bulletList')?.bulletStyle;
  const currentStyle: BulletStyleType =
    rawStyle === 'circle' || rawStyle === 'square' || rawStyle === 'disc'
      ? rawStyle
      : 'disc';

  const handleMainClick = () => {
    if (isBulletActive) {
      // Jika sudah aktif, matikan (toggle off)
      editor.chain().focus().toggleBulletList().run();
    } else {
      // Jika belum aktif, nyalakan dengan disc
      editor.chain().focus().setBulletStyle('disc').run();
    }
  };

   const selectStyle = (style: BulletStyleType) => {
    // Cukup panggil setBulletStyle
    editor.chain().focus().setBulletStyle(style).run();
    setOpen(false);
  };
  const renderBulletIcon = (style: BulletStyleType, active: boolean) => {
    const color = active ? 'bg-sky-700 border-sky-700' : 'bg-slate-800 border-slate-800';
    if (style === 'circle') return <span className={`w-2 h-2 rounded-full border inline-block ${color}`} />;
    if (style === 'square') return <span className={`w-2 h-2 inline-block ${color}`} />;
    return <span className={`w-2 h-2 rounded-full inline-block ${color}`} />;
  };

  return (
    <div
      className="relative inline-flex items-center rounded-lg shrink-0"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        title={isBulletActive ? `Bullet List (${currentStyle})` : 'Bullet List'}
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleMainClick}
        className={`h-7 px-2 inline-flex items-center justify-center rounded-l-lg transition ${
          isBulletActive ? 'bg-sky-50 text-sky-700' : 'text-slate-700 hover:bg-slate-100'
        }`}
      >
        <List className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        title="Pilih Gaya Bullet"
        aria-label="Pilih Gaya Bullet"
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className={`h-7 px-1 inline-flex items-center justify-center rounded-r-lg transition ${
          isBulletActive
            ? 'bg-sky-50/70 text-sky-700 hover:bg-sky-100'
            : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700'
        }`}
      >
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-40 rounded-xl bg-white py-1.5 shadow-xl border border-slate-200 z-50">
          {BULLET_ITEMS.map((item) => {
            const active = isBulletActive && currentStyle === item.style;
            return (
              <button
                key={item.style}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectStyle(item.style)}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between transition ${
                  active ? 'bg-sky-50 text-sky-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {renderBulletIcon(item.style, active)}
                  <span>{item.label}</span>
                </span>
                {active && <span className="text-[10px]">●</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}