// src/components/tulist/TulistNumberingMenu.tsx
import React, { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { ChevronDown, ListOrdered, RotateCcw, CornerDownRight, Hash } from 'lucide-react';
import type { NumberFormatType, NumberingModeType } from '../../editor/extensions/TulistOrderedList';

interface TulistNumberingMenuProps {
  editor: Editor | null;
}

const FORMAT_OPTIONS: { value: NumberFormatType; label: string; sample: string }[] = [
  { value: 'decimal', label: 'Angka Standar', sample: '1.' },
  { value: 'lower-alpha', label: 'Huruf Kecil Titik', sample: 'a.' },
  { value: 'upper-alpha', label: 'Huruf Kapital Titik', sample: 'A.' },
  { value: 'lower-paren', label: 'Huruf Kecil Kurung', sample: 'a)' },
  { value: 'upper-paren', label: 'Huruf Kapital Kurung', sample: 'A)' },
];

export function TulistNumberingMenu({ editor }: TulistNumberingMenuProps) {
  const [open, setOpen] = useState(false);
  const [customInput, setCustomInput] = useState('1');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const isActive = Boolean(editor?.isActive('orderedList'));
  const attrs = editor?.getAttributes('orderedList') ?? {};
  const activeFormat = (attrs.numberFormat as NumberFormatType) || 'decimal';
  const activeStart = Number(attrs.start) || 1;
  const activeMode = (attrs.numberingMode as NumberingModeType) || 'reset';

  const handleOpenToggle = () => {
    setCustomInput(String(activeStart));
    setOpen((prev) => !prev);
  };

  const applyFormat = (format: NumberFormatType) => {
    if (!editor) return;
    editor.chain().focus().setNumberFormat(format).run();
    setOpen(false);
  };

  const handleContinue = () => {
    if (!editor) return;
    editor.chain().focus().continueNumbering().run();
    setOpen(false);
  };

  const handleReset = () => {
    if (!editor) return;
    editor.chain().focus().resetNumbering().run();
    setCustomInput('1');
    setOpen(false);
  };

  const handleApplyCustomStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    const parsed = parseInt(customInput, 10);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    editor.chain().focus().setCustomStart(parsed).run();
    setOpen(false);
  };
const handleCustomStartClick = () => {
  if (!editor) return;
  const parsed = parseInt(customInput, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return;

  const chain = editor.chain().focus() as unknown as Record<string, (...args: unknown[]) => unknown>;
  if (typeof chain.setCustomStart === 'function') {
    (chain.setCustomStart(parsed) as { run: () => boolean }).run();
  } else {
    editor
      .chain()
      .focus()
      .updateAttributes('orderedList', {
        start: parsed,
        numberingMode: 'custom',
      })
      .run();
  }
  setOpen(false);
};
  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <div
        className={`inline-flex items-center rounded-full transition ${
          isActive
            ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-200'
            : 'text-slate-600 hover:bg-slate-100'
        }`}
      >
        <button
          type="button"
          title="Ordered List / Numbering"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          className="inline-flex items-center justify-center w-7 h-8 rounded-l-full"
        >
          <ListOrdered className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="Pilihan Format & Aksi Numbering"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleOpenToggle}
          className="inline-flex items-center justify-center pr-2 pl-0.5 h-8 rounded-r-full"
        >
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>

      {open && (
        <div
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => e.stopPropagation()}
          className="absolute left-0 top-10 z-40 w-64 rounded-2xl bg-white shadow-xl border border-slate-200/90 p-2 text-xs text-slate-700"
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Format Numbering (5 Standar)
          </div>

          <div className="space-y-0.5">
            {FORMAT_OPTIONS.map((opt) => {
              const selected = isActive && activeFormat === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => applyFormat(opt.value)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition ${
                    selected
                      ? 'bg-sky-50 text-sky-700 font-semibold'
                      : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                    {opt.sample}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="my-2 border-t border-slate-100" />

          <div className="px-2 py-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Urutan & Aksi</span>
            <span className="font-mono normal-case text-slate-500">
              Start: {activeStart} ({activeMode})
            </span>
          </div>

          <div className="space-y-1">
            <button
              type="button"
              disabled={!isActive}
              onClick={handleContinue}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none"
            >
              <CornerDownRight className="w-3.5 h-3.5 text-slate-500" />
              <span>Continue dari List Sebelumnya</span>
            </button>

            <button
              type="button"
              disabled={!isActive}
              onClick={handleReset}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Reset Numbering (Mulai 1)</span>
            </button>

            <form
              onSubmit={handleApplyCustomStart}
              className="pt-1 px-2 flex items-center gap-1.5"
            >
              <div
            onMouseDown={(e) => {
                e.stopPropagation();
            }}
            className="pt-1 px-2 flex items-center gap-1.5"
            >
            <Hash className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
                type="number"
                min={1}
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                onKeyDown={(e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCustomStartClick();
                }
                }}
                aria-label="Custom start number"
                className="w-16 px-2 py-1 rounded border border-slate-200 text-xs font-mono focus:outline-none focus:border-sky-500"
            />
            <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleCustomStartClick}
                className="flex-1 px-2 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-medium hover:bg-slate-800"
            >
                Custom Start
            </button>
            </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}