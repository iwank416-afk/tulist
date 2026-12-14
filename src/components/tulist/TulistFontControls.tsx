// src/components/tulist/TulistFontControls.tsx
import React, { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';

interface TulistFontControlsProps {
  editor: Editor | null;
}

const FONT_FAMILIES = [
  { label: 'Default (Inter)', value: '' },
  { label: 'Plus Jakarta Sans', value: 'Plus Jakarta Sans, sans-serif' },
  { label: 'IBM Plex Sans', value: 'IBM Plex Sans, sans-serif' },
  { label: 'Source Serif 4', value: 'Source Serif 4, serif' },
  { label: 'Merriweather', value: 'Merriweather, serif' },
  { label: 'JetBrains Mono', value: 'JetBrains Mono, monospace' },
  { label: 'Times New Roman', value: 'Times New Roman, serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
];

const FONT_SIZES = [
  { label: 'Default', value: '' },
  { label: '10 pt', value: '10pt' },
  { label: '11 pt', value: '11pt' },
  { label: '12 pt', value: '12pt' },
  { label: '14 pt', value: '14pt' },
  { label: '16 pt', value: '16pt' },
  { label: '18 pt', value: '18pt' },
  { label: '24 pt', value: '24pt' },
  { label: '32 pt', value: '32pt' },
];

export function TulistFontControls({ editor }: TulistFontControlsProps) {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const refresh = () => {
      if (!editor.isDestroyed) {
        setTick((t) => t + 1);
      }
    };
    editor.on('selectionUpdate', refresh);
    editor.on('transaction', refresh);
    return () => {
      editor.off('selectionUpdate', refresh);
      editor.off('transaction', refresh);
    };
  }, [editor]);

  if (!editor || editor.isDestroyed) {
    return null;
  }

  const textStyleAttrs = editor.getAttributes('textStyle') as {
    fontFamily?: string;
    fontSize?: string;
  };

  const activeFontFamily = textStyleAttrs.fontFamily ?? '';
  const activeFontSize = textStyleAttrs.fontSize ?? '';

    const handleFontFamilyChange = (
  value: string,
  selectEl?: HTMLSelectElement | null
) => {
  selectEl?.blur();
  if (!editor || editor.isDestroyed) return;
  if (!value) {
    editor.chain().focus().unsetFontFamily().run();
    return;
  }
  editor.chain().focus().setFontFamily(value).run();
};

    const handleFontSizeChange = (
  value: string,
  selectEl?: HTMLSelectElement | null
) => {
  selectEl?.blur();
  if (!editor || editor.isDestroyed) return;
  if (!value) {
    editor.chain().focus().unsetFontSize().run();
    return;
  }
  editor.chain().focus().setFontSize(value).run();
};

  return (
    <div
  onMouseDown={(e) => e.stopPropagation()}
  className="inline-flex items-center gap-1 shrink-0"
>
  <select
  aria-label="Jenis Font"
  title="Jenis Font"
  value={activeFontFamily}
  onChange={(e) => handleFontFamilyChange(e.target.value, e.currentTarget)}
  className="h-7 max-w-[132px] px-1.5 rounded-md border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500"
>
  {FONT_FAMILIES.map((f) => (
    <option key={f.label} value={f.value}>
      {f.label}
    </option>
  ))}
</select>

  <select
  aria-label="Ukuran Font"
  title="Ukuran Font"
  value={activeFontSize}
  onChange={(e) => handleFontSizeChange(e.target.value, e.currentTarget)}
  className="h-7 w-[74px] px-1.5 rounded-md border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-500"
>
  {FONT_SIZES.map((s) => (
    <option key={s.label} value={s.value}>
      {s.label}
    </option>
  ))}
</select>
</div>
  );
}