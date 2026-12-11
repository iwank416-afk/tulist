import React, { useEffect } from 'react';
import { Bold, Italic, Copy, Scissors, ClipboardPaste, Trash2 } from 'lucide-react';

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
}

interface TulistContextMenuProps {
  menu: ContextMenuState;
  onClose: () => void;
  onBold: () => void;
  onItalic: () => void;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onDeleteSection: () => void;
}

export function TulistContextMenu({
  menu,
  onClose,
  onBold,
  onItalic,
  onCopy,
  onCut,
  onPaste,
  onDeleteSection,
}: TulistContextMenuProps) {
  useEffect(() => {
    if (!menu.visible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const handleWindowMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-tulist-context-menu="true"]')) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleWindowMouseDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleWindowMouseDown);
    };
  }, [menu.visible, onClose]);

  if (!menu.visible) return null;

  return (
    <div
      data-tulist-context-menu="true"
      style={{ top: menu.y, left: menu.x }}
      onMouseLeave={onClose}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-50 w-52 rounded-xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-2xl p-1.5 text-xs text-slate-700"
    >
      <button
        type="button"
        onClick={() => {
          onBold();
          onClose();
        }}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
      >
        <span className="flex items-center gap-2">
          <Bold className="w-3.5 h-3.5 text-slate-500" /> Bold
        </span>
        <span className="text-[10px] font-mono text-slate-400">Ctrl+B</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onItalic();
          onClose();
        }}
        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
      >
        <span className="flex items-center gap-2">
          <Italic className="w-3.5 h-3.5 text-slate-500" /> Italic
        </span>
        <span className="text-[10px] font-mono text-slate-400">Ctrl+I</span>
      </button>

      <div className="my-1 border-t border-slate-100" />

      <button
        type="button"
        onClick={() => {
          onCut();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
      >
        <Scissors className="w-3.5 h-3.5 text-slate-500" /> Cut
      </button>

      <button
        type="button"
        onClick={() => {
          onCopy();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
      >
        <Copy className="w-3.5 h-3.5 text-slate-500" /> Copy
      </button>

      <button
        type="button"
        onClick={() => {
          onPaste();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
      >
        <ClipboardPaste className="w-3.5 h-3.5 text-slate-500" /> Paste
      </button>

      <div className="my-1 border-t border-slate-100" />

      <button
        type="button"
        onClick={() => {
          onDeleteSection();
          onClose();
        }}
        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 font-medium"
      >
        <Trash2 className="w-3.5 h-3.5" /> Hapus Blok Aktif
      </button>
    </div>
  );
}