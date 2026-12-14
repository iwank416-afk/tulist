// src/components/tulist/TulistInsertTableDialog.tsx
import React, { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Table as TableIcon, X } from 'lucide-react';

interface TulistInsertTableDialogProps {
  editor: Editor | null;
  open: boolean;
  onClose: () => void;
  defaultRows?: number;
  defaultCols?: number;
}

export function TulistInsertTableDialog({
  editor,
  open,
  onClose,
  defaultRows = 10,
  defaultCols = 4,
}: TulistInsertTableDialogProps) {
  const [rows, setRows] = useState<number>(defaultRows);
  const [cols, setCols] = useState<number>(defaultCols);
  const [withHeaderRow, setWithHeaderRow] = useState<boolean>(true);

  if (!open || !editor || editor.isDestroyed) {
    return null;
  }

  const handleInsert = (e: React.FormEvent) => {
    e.preventDefault();
    const safeRows = Math.max(1, Math.min(100, Number(rows) || 3));
    const safeCols = Math.max(1, Math.min(20, Number(cols) || 3));

    editor
      .chain()
      .focus()
      .insertTable({
        rows: safeRows,
        cols: safeCols,
        withHeaderRow,
      })
      .run();

    onClose();
  };

  return (
    <div
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[1px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs rounded-2xl bg-white p-4 shadow-2xl border border-slate-200 text-slate-800"
      >
        <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-100">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <TableIcon className="w-4 h-4 text-sky-600" />
            <span>Sisipkan Tabel Kustom</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleInsert} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 font-medium text-slate-600">
              <span>Jumlah Baris (Row)</span>
              <input
                type="number"
                min={1}
                max={100}
                value={rows}
                onChange={(e) => setRows(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </label>

            <label className="flex flex-col gap-1 font-medium text-slate-600">
              <span>Jumlah Kolom (Col)</span>
              <input
                type="number"
                min={1}
                max={20}
                value={cols}
                onChange={(e) => setCols(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {[
              { label: '3×3 (Default)', r: 3, c: 3 },
              { label: '10×4', r: 10, c: 4 },
              { label: '25×5', r: 25, c: 5 },
              { label: '50×6', r: 50, c: 6 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setRows(preset.r);
                  setCols(preset.c);
                }}
                className="px-2 py-1 rounded-md bg-slate-100 hover:bg-sky-50 hover:text-sky-700 text-slate-600 font-medium transition"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 pt-1 text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={withHeaderRow}
              onChange={(e) => setWithHeaderRow(e.target.checked)}
              className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>Gunakan baris pertama sebagai Header</span>
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 font-medium"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-medium shadow-sm"
            >
              Buat Tabel ({Math.max(1, Math.min(100, rows || 3))}×
              {Math.max(1, Math.min(20, cols || 3))})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}