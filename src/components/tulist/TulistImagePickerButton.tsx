// src/components/tulist/TulistImagePickerButton.tsx
import React, { useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Image as ImageIcon, Upload, Link2 } from 'lucide-react';

interface TulistImagePickerButtonProps {
  editor: Editor | null;
}

export function TulistImagePickerButton({ editor }: TulistImagePickerButtonProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const insertImageAndFocusNextLine = (src: string, alt = 'Gambar') => {
    const trimmed = src.trim();
    if (!trimmed) return;

    if (!editor) {
      setStatusMsg('Editor belum aktif. Klik area teks dulu.');
      return;
    }

    const { state } = editor;
    const { from } = state.selection;
    const charBefore = from > 1 ? state.doc.textBetween(from - 2, from - 1, '', '') : '';

    const chain = editor.chain().focus();
    if (charBefore === '/') {
      chain.deleteRange({ from: from - 2, to: from - 1 });
    }

    // Sisipkan gambar lalu tambahkan paragraf baru di bawahnya agar kursor siap mengetik
    chain
      .insertContent([
        {
          type: 'image',
          attrs: {
            src: trimmed,
            alt,
            title: alt,
          },
        },
        {
          type: 'paragraph',
        },
      ])
      .setTextSelection(editor.state.doc.content.size - 1)
      .focus('end')
      .scrollIntoView()
      .run();

    setStatusMsg('');
    setUrlInput('');
    setOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatusMsg('Memuat gambar...');
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        insertImageAndFocusNextLine(reader.result, file.name);
      } else {
        setStatusMsg('Gagal membaca file gambar.');
      }
    };

    reader.onerror = () => {
      setStatusMsg('Error saat membaca file.');
    };

    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    insertImageAndFocusNextLine(urlInput, 'Gambar');
  };

  return (
    <div className="relative inline-flex items-center" onClick={(e) => e.stopPropagation()}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <button
        type="button"
        title="Sisipkan Gambar"
        aria-label="Sisipkan Gambar"
        onClick={() => {
          setStatusMsg('');
          setOpen((prev) => !prev);
        }}
        className="p-1.5 rounded-full text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
      >
        <ImageIcon className="w-4 h-4 text-slate-700 stroke-[2.1]" />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-40 w-64 rounded-xl bg-white shadow-xl border border-slate-200/90 p-2.5 text-xs text-slate-700 space-y-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 font-medium transition"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Pilih Gambar dari Perangkat...</span>
          </button>

          <form onSubmit={handleUrlSubmit} className="space-y-1.5 pt-1 border-t border-slate-100">
            <label className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Link2 className="w-3 h-3" /> Atau URL Gambar
            </label>
            <div className="flex items-center gap-1">
              <input
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://..."
                className="flex-1 min-w-0 px-2 py-1 rounded-md border border-slate-200 text-xs focus:outline-none focus:border-sky-400"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-900 text-white font-medium"
              >
                Sisip
              </button>
            </div>
          </form>

          {statusMsg && (
            <p className="text-[11px] text-amber-700 bg-amber-50 px-2 py-1 rounded">
              {statusMsg}
            </p>
          )}
        </div>
      )}
    </div>
  );
}