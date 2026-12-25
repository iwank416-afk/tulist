// src/components/tulist/TulistFontControls.tsx
import { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';

interface TulistFontControlsProps {
  editor: Editor | null;
}

const FONT_FAMILIES = [
  { label: 'Default (Inter)', value: '' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Calibri', value: 'Calibri, sans-serif' },
  { label: 'Segoe UI', value: '"Segoe UI", system-ui, sans-serif' },
  { label: 'Georgia', value: 'Georgia, Cambria, serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", ui-monospace, monospace' },
];

const FONT_SIZES = [
  { label: 'Default', value: '' },
  { label: '12px', value: '12px' },
  { label: '14px', value: '14px' },
  { label: '16px', value: '16px' },
  { label: '18px', value: '18px' },
  { label: '20px', value: '20px' },
  { label: '24px', value: '24px' },
];

function normalizeFontFamily(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  const cleaned = raw.replace(/['"]+/g, '').trim().toLowerCase();
  if (
    cleaned.startsWith('ui-sans-serif') ||
    cleaned.startsWith('system-ui') ||
    cleaned.includes('inter')
  ) {
    return '';
  }
  if (cleaned.includes('arial') || cleaned.includes('helvetica')) {
    return 'Arial, Helvetica, sans-serif';
  }
  if (cleaned.includes('calibri')) return 'Calibri, sans-serif';
  if (cleaned.includes('segoe')) return '"Segoe UI", system-ui, sans-serif';
  if (cleaned.includes('georgia') || cleaned.includes('cambria')) {
    return 'Georgia, Cambria, serif';
  }
  if (cleaned.includes('times')) return '"Times New Roman", Times, serif';
  if (cleaned.includes('jetbrains') || cleaned.includes('mono')) {
    return '"JetBrains Mono", ui-monospace, monospace';
  }
  return raw.trim();
}

function normalizeFontSize(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) return `${trimmed}px`;
  // Konversi ringan pt -> px (1pt = 1.333px) bila berasal dari paste Word
  const ptMatch = trimmed.match(/^([\d.]+)pt$/);
  if (ptMatch) {
    const px = Math.round(parseFloat(ptMatch[1]) * 1.3333);
    return `${px}px`;
  }
  return trimmed;
}

function readSelectionStyleFallback(editor: Editor): {
  fontFamily: string;
  fontSize: string;
} {
  try {
    const { state, view } = editor;
    const { from, to, $from } = state.selection;

    // 1. Cek mark textStyle di posisi sekitar kursor (termasuk saat klik di paragraf)
    const marksAtCursor =
      state.storedMarks ??
      $from.marks() ??
      state.doc.resolve(Math.min(from, state.doc.content.size)).marks();

    const textStyleMark = marksAtCursor.find((m) => m.type.name === 'textStyle');
    let fontFamily = normalizeFontFamily(textStyleMark?.attrs?.fontFamily);
    let fontSize = normalizeFontSize(
      textStyleMark?.attrs?.fontSize ?? textStyleMark?.attrs?.size
    );

    // 2. Jika masih kosong dan ada range seleksi, scan mark textStyle pertama di dalam range
    if ((!fontFamily || !fontSize) && from !== to) {
      state.doc.nodesBetween(from, to, (node) => {
        if (!node.isText) return;
        const ts = node.marks.find((m) => m.type.name === 'textStyle');
        if (!ts) return;
        if (!fontFamily) fontFamily = normalizeFontFamily(ts.attrs?.fontFamily);
        if (!fontSize) {
          fontSize = normalizeFontSize(ts.attrs?.fontSize ?? ts.attrs?.size);
        }
      });
    }

    // 3. Fallback DOM untuk mendeteksi font/ukuran khusus paragraf lain (mis. heading/code/paste)
    if (!fontFamily || !fontSize) {
      const domPos = view.domAtPos(Math.min(from, state.doc.content.size));
      const baseEl =
        domPos.node instanceof HTMLElement
          ? domPos.node
          : domPos.node.parentElement;
      const targetEl = baseEl?.closest(
        'p, h1, h2, h3, li, td, th, pre, code, span'
      );
      if (targetEl) {
        const cs = window.getComputedStyle(targetEl);
        if (!fontFamily) fontFamily = normalizeFontFamily(cs.fontFamily);
        if (!fontSize) {
          const parsedSize = normalizeFontSize(cs.fontSize);
          // Jangan paksa 16px default sebagai override kalau bukan heading/code
          const isSpecialBlock = /^H[1-6]$|^PRE$|^CODE$/.test(targetEl.tagName);
          if (isSpecialBlock || parsedSize !== '16px') {
            fontSize = parsedSize;
          }
        }
      }
    }

    return { fontFamily, fontSize };
  } catch {
    return { fontFamily: '', fontSize: '' };
  }
}

export function TulistFontControls({ editor }: TulistFontControlsProps) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const onSync = () => {
      if (!editor.isDestroyed) {
        setTick((n) => (n + 1) % 100000);
      }
    };
    editor.on('selectionUpdate', onSync);
    editor.on('transaction', onSync);
    editor.on('update', onSync);
    editor.on('focus', onSync);
    return () => {
      editor.off('selectionUpdate', onSync);
      editor.off('transaction', onSync);
      editor.off('update', onSync);
      editor.off('focus', onSync);
    };
  }, [editor]);

  const attrs =
    editor && !editor.isDestroyed ? editor.getAttributes('textStyle') : {};
  const fallback =
    editor && !editor.isDestroyed
      ? readSelectionStyleFallback(editor)
      : { fontFamily: '', fontSize: '' };

  const fontFamily =
    normalizeFontFamily(attrs.fontFamily) || fallback.fontFamily;
  const fontSize =
    normalizeFontSize(attrs.fontSize ?? attrs.size) || fallback.fontSize;

  const hasFont = FONT_FAMILIES.some((o) => o.value === fontFamily);
  const hasSize = FONT_SIZES.some((o) => o.value === fontSize);

  return (
    <div className="inline-flex items-center gap-1.5">
      <select
        aria-label="Font Family"
        disabled={!editor}
        value={fontFamily}
        onMouseDown={(e) => e.stopPropagation()}
        onChange={(e) => {
          if (!editor || editor.isDestroyed) return;
          const v = e.target.value;
          const chain = editor.chain().focus() as unknown as {
            setFontFamily?: (f: string) => { run: () => boolean };
            unsetFontFamily?: () => { run: () => boolean };
          };
          if (!v) chain.unsetFontFamily?.().run();
          else chain.setFontFamily?.(v).run();
        }}
        className={`h-7 px-2 rounded-full border text-xs ${
          fontFamily
            ? 'border-sky-300 bg-sky-50 text-sky-800 font-medium'
            : 'border-slate-200 bg-white/90 text-slate-700'
        }`}
      >
        {!hasFont && fontFamily && (
          <option value={fontFamily}>{fontFamily}</option>
        )}
        {FONT_FAMILIES.map((o) => (
          <option key={o.label} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <select
        aria-label="Font Size"
        disabled={!editor}
        value={fontSize}
        onMouseDown={(e) => e.stopPropagation()}
        onChange={(e) => {
          if (!editor || editor.isDestroyed) return;
          const v = e.target.value;
          const chain = editor.chain().focus() as unknown as {
            setFontSize?: (s: string) => { run: () => boolean };
            unsetFontSize?: () => { run: () => boolean };
          };
          if (!v) chain.unsetFontSize?.().run();
          else chain.setFontSize?.(v).run();
        }}
        className={`h-7 px-2 rounded-full border text-xs ${
          fontSize
            ? 'border-sky-300 bg-sky-50 text-sky-800 font-medium'
            : 'border-slate-200 bg-white/90 text-slate-700'
        }`}
      >
        {!hasSize && fontSize && <option value={fontSize}>{fontSize}</option>}
        {FONT_SIZES.map((o) => (
          <option key={o.label} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}