// src/components/tulist/TulistBulletMenu.tsx
import React, { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { ChevronDown, List, RotateCcw } from 'lucide-react';
import type { BulletStyleType } from '../../editor/mainEditorExtensions';

interface TulistBulletMenuProps {
  editor: Editor | null;
}

const BULLET_ITEMS: { style: BulletStyleType; label: string }[] = [
  { style: 'disc', label: 'Dot Hitam' },
  { style: 'circle', label: 'Circle' },
  { style: 'square', label: 'Square' },
];

const BULLET_SWATCHES: { label: string; color: string | null; preview: string }[] = [
  { label: 'Default', color: null, preview: '#0f172a' },
  { label: 'Biru', color: '#0284c7', preview: '#0284c7' },
  { label: 'Merah', color: '#e11d48', preview: '#e11d48' },
  { label: 'Hijau', color: '#059669', preview: '#059669' },
  { label: 'Amber', color: '#d97706', preview: '#d97706' },
  { label: 'Ungu', color: '#7c3aed', preview: '#7c3aed' },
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

  if (!editor || editor.isDestroyed) {
    return null;
  }

  const isBulletActive = !editor.isActive('taskList') && editor.isActive('bulletList');
  const bulletAttrs = editor.getAttributes('bulletList') as {
    bulletStyle?: BulletStyleType;
    bulletColor?: string | null;
  };

  const rawStyle = bulletAttrs?.bulletStyle;
  const currentStyle: BulletStyleType =
    rawStyle === 'circle' || rawStyle === 'square' || rawStyle === 'disc'
      ? rawStyle
      : 'disc';

  const currentColor: string | null = bulletAttrs?.bulletColor ?? null;
  const pickerValue = currentColor && /^#[0-9a-fA-F]{6}$/.test(currentColor) ? currentColor : '#0f172a';

 const applyDefaultDisc = () => {
  if (!editor || editor.isDestroyed) return;
  editor.chain().focus().setBulletStyle('disc').run();
};

  const selectStyle = (style: BulletStyleType) => {
  if (!editor || editor.isDestroyed) return;
  editor.chain().focus().setBulletStyle(style).run();
  setOpen(false);
};

  const selectColor = (color: string | null, closeAfter = false) => {
  if (!editor || editor.isDestroyed) return;
  editor.chain().focus().setBulletColor(color).run();
  if (closeAfter) {
    setOpen(false);
  }
}

  const renderBulletIcon = (style: BulletStyleType) => {
    const color = currentColor || '#0f172a';
    if (style === 'circle') {
      return (
        <span
          style={{ borderColor: color }}
          className="w-2 h-2 rounded-full border inline-block"
        />
      );
    }
    if (style === 'square') {
      return (
        <span
          style={{ backgroundColor: color }}
          className="w-2 h-2 inline-block"
        />
      );
    }
    return (
      <span
        style={{ backgroundColor: color }}
        className="w-2 h-2 rounded-full inline-block"
      />
    );
  };

  return (
    <div
      className="relative inline-flex items-center rounded-lg shrink-0"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        title="Bullet List (Default Dot Hitam)"
        onMouseDown={(e) => e.preventDefault()}
        onClick={applyDefaultDisc}
        className={`h-7 px-2 inline-flex items-center justify-center rounded-l-lg text-slate-700 hover:bg-slate-100 ${
          isBulletActive ? 'bg-sky-50 text-sky-700' : ''
        }`}
      >
        <List className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        title="Pilih Gaya & Warna Bullet"
        aria-label="Pilih Gaya & Warna Bullet"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className={`h-7 px-1 inline-flex items-center justify-center rounded-r-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 ${
          isBulletActive ? 'bg-sky-50/70 text-sky-700' : ''
        }`}
      >
        <ChevronDown className="w-3 h-3" />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-48 rounded-xl bg-white py-1.5 shadow-xl border border-slate-200 z-50">
          <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Bentuk Bullet
          </div>

          {BULLET_ITEMS.map((item) => {
            const active = isBulletActive && currentStyle === item.style;
            return (
              <button
                key={item.style}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectStyle(item.style)}
                className={`w-full px-3 py-1.5 text-left text-xs flex items-center justify-between ${
                  active
                    ? 'bg-sky-50 text-sky-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {renderBulletIcon(item.style)}
                  <span>{item.label}</span>
                </span>
                {active && <span className="text-[10px]">●</span>}
              </button>
            );
          })}

          <div className="my-1.5 border-t border-slate-100" />

          <div className="px-3 py-1 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Warna Bullet
            </span>
            {currentColor && (
              <button
                type="button"
                title="Reset warna bullet"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectColor(null, false)}
                className="inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="px-3 py-1.5 flex items-center gap-1.5 flex-wrap">
            {BULLET_SWATCHES.map((swatch) => {
              const selected = currentColor === swatch.color;
              return (
                <button
                  key={swatch.label}
                  type="button"
                  title={swatch.label}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectColor(swatch.color, false)}
                  style={{ backgroundColor: swatch.preview }}
                  className={`w-4 h-4 rounded-full border transition ${
                    selected
                      ? 'ring-2 ring-sky-500 ring-offset-1 border-white scale-110'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                />
              );
            })}

            <label
              title="Pilih warna kustom"
              className="w-5 h-5 rounded-full border border-slate-300 overflow-hidden inline-flex items-center justify-center cursor-pointer bg-slate-50 hover:border-slate-400"
            >
              <input
                type="color"
                value={pickerValue}
                onInput={(e) => selectColor((e.target as HTMLInputElement).value, false)}
                onChange={(e) => selectColor(e.target.value, false)}
                className="w-7 h-7 -m-1 cursor-pointer border-0 bg-transparent p-0"
              />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}