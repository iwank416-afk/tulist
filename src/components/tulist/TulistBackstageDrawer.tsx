import React from 'react';
import {
  FilePlus2,
  FolderOpen,
  Save,
  Printer,
  FileUp,
  Clock,
  Share2,
} from 'lucide-react';

export interface TulistBackstageDrawerProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  showBackstage: boolean;
  setShowBackstage: (show: boolean) => void;
  docTitle: string;
  setDocTitle: (title: string) => void;
  isSaved: boolean;
  isSaving?: boolean;
  onSave: () => void;
  onSaveAs?: () => void;
  onNewDocument?: () => void;
  onOpenFile?: () => void;
}

const TABS = ['File', 'Home', 'Insert', 'Page Layout', 'Review', 'View'];

const ACTION_CARDS = [
  {
    key: 'new',
    label: 'Dokumen Baru',
    badge: 'New',
    badgeBg: 'bg-blue-500 text-white',
    iconBg: 'bg-blue-50 text-blue-600',
    icon: FilePlus2,
  },
  {
    key: 'open',
    label: 'Buka File',
    badge: 'Open',
    badgeBg: 'bg-slate-600 text-white',
    iconBg: 'bg-slate-100 text-slate-600',
    icon: FolderOpen,
  },
  {
    key: 'save',
    label: 'Simpan',
    badge: 'Save',
    badgeBg: 'bg-teal-600 text-white',
    iconBg: 'bg-teal-50 text-teal-600',
    icon: Save,
  },
  {
    key: 'print',
    label: 'Cetak / PDF',
    badge: 'Print',
    badgeBg: 'bg-indigo-600 text-white',
    iconBg: 'bg-indigo-50 text-indigo-600',
    icon: Printer,
  },
  {
    key: 'pdf-to-tulist',
    label: 'PDF → Tulist',
    badge: 'Soon',
    badgeBg: 'bg-amber-500 text-white',
    iconBg: 'bg-amber-50 text-amber-600',
    icon: FileUp,
  },
] as const;

export function TulistBackstageDrawer({
  activeTab,
  setActiveTab,
  showBackstage,
  setShowBackstage,
  docTitle,
  setDocTitle,
  isSaved,
  isSaving = false,
  onSave,
  onSaveAs,
  onNewDocument,
  onOpenFile,
}: TulistBackstageDrawerProps) {
  const handleCardAction = (key: (typeof ACTION_CARDS)[number]['key']) => {
    if (key === 'save') {
      onSave();
    } else if (key === 'new') {
      onNewDocument?.();
    } else if (key === 'open') {
      onOpenFile?.();
    } else if (key === 'print') {
      window.print();
    }
    setShowBackstage(false);
  };

  return (
    <header
      onMouseLeave={() => setShowBackstage(false)}
      className="tulist-header bg-white/65 backdrop-blur-xl border-b border-white/60 shadow-[0_4px_24px_rgba(15,23,42,0.04)] z-30"
    >
      {/* Document Info, Save Actions, Draft Badge, Collaborators & Share */}
      <div className="flex items-center justify-between px-5 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-teal-600 to-cyan-500 text-white font-bold flex items-center justify-center shadow-sm">
            t
          </div>
          <input
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            aria-label="Judul Dokumen"
            className="text-base font-semibold text-slate-800 bg-transparent hover:bg-white/50 focus:bg-white focus:outline-none px-1.5 py-0.5 rounded transition"
          />
          <span className="text-xs text-slate-500">
            - {isSaving ? 'Menyimpan...' : isSaved ? 'Tersimpan' : 'Belum disimpan'}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            title="Simpan (.tulist) — Ctrl+S"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Menyimpan...' : 'Save'}</span>
          </button>

          {onSaveAs && (
            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveAs}
              title="Simpan Sebagai (.tulist) — Ctrl+Shift+S"
              className="px-3 py-1.5 rounded-lg bg-white/80 hover:bg-white disabled:opacity-50 text-slate-700 text-xs font-semibold border border-slate-200/90 transition"
            >
              Save As
            </button>
          )}

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
              isSaved
                ? 'bg-emerald-50/90 text-emerald-700 border-emerald-200/80'
                : 'bg-amber-50/90 text-amber-700 border-amber-200/80'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isSaved ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'
              }`}
            />
            {isSaved ? 'Saved' : 'Draft'}
          </span>

          <div className="flex -space-x-2">
            {['bg-sky-600', 'bg-indigo-600', 'bg-emerald-600'].map((bg, idx) => (
              <div
                key={idx}
                className={`w-7 h-7 rounded-full ${bg} text-white text-[11px] font-semibold flex items-center justify-center ring-2 ring-white`}
              >
                {['RA', 'TM', 'DV'][idx]}
              </div>
            ))}
          </div>

          <button
            type="button"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white/80 hover:bg-white text-slate-700 text-xs font-semibold border border-slate-200/90 transition"
          >
            <Share2 className="w-3.5 h-3.5 text-slate-500" />
            Bagikan
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div
        onMouseEnter={() => setShowBackstage(true)}
        className="flex items-center gap-1 px-5 border-b border-slate-200/60 text-xs"
      >
        {TABS.map((tab) => (
          <button
            type="button"
            key={tab}
            onMouseEnter={() => setShowBackstage(true)}
            onClick={() => {
              setActiveTab(tab);
              setShowBackstage(true);
            }}
            className={`px-3.5 py-2 font-medium rounded-t-lg transition-all ${
              activeTab === tab
                ? 'bg-white/80 text-slate-900 font-semibold border-t border-x border-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Hover-Sticky Backstage Flexcard */}
      <div
        onMouseEnter={() => setShowBackstage(true)}
        className={`transition-all duration-300 ease-in-out overflow-hidden bg-white/55 backdrop-blur-md ${
          showBackstage
            ? 'max-h-64 opacity-100 py-3 px-5 border-b border-white/70'
            : 'max-h-0 opacity-0 py-0 px-5 pointer-events-none'
        }`}
      >
        <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase mb-2">
          Aksi Dokumen & Konversi
        </p>

        <div className="tulist-cards-grid grid grid-cols-5 gap-3 mb-3">
          {ACTION_CARDS.map((card) => (
            <button
              type="button"
              key={card.key}
              onClick={() => handleCardAction(card.key)}
              className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/85 hover:bg-white border border-white shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <div className={`p-1.5 rounded-lg ${card.iconBg}`}>
                  <card.icon className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-slate-700">{card.label}</span>
              </div>
              <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${card.badgeBg}`}>
                {card.badge}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <span className="font-bold uppercase tracking-wider text-[10px]">Recent Files:</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> Belum ada riwayat dokumen.
          </span>
        </div>
      </div>
    </header>
  );
}