// src/pages/TulistWorkspace.tsx (bagian paginasi & kanvas)
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import {
  Undo2,
  Redo2,
  ChevronDown,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Quote,
  List,
  ListOrdered,
  CheckSquare,
  Table,
  Link2,
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  Zap,
  PlusSquare,
  Magnet,
  FilePlus,
} from 'lucide-react';
import { TulistBackstageDrawer } from '../components/tulist/TulistBackstageDrawer';
import { PillBtn, Divider } from '../components/tulist/TulistToolbarControls';
import {
  TulistBlockDndWrapper,
  DocSectionItem,
  FlexcardAlign,
} from '../components/tulist/TulistBlockDndWrapper';
import { TulistContextMenu } from '../components/tulist/TulistContextMenu';
import { FlexcardEditorItem } from '../components/flexbox/FlexcardEditorItem';

interface SectionWithText extends DocSectionItem {
  plainText?: string;
}

const PAGE_HEIGHT_PX = 1080;

const INITIAL_SECTIONS: SectionWithText[] = [
  {
    id: 'sec-intro',
    label: 'Flexcard #1',
    html: '<p></p>',
    plainText: '',
    align: 'full',
  },
];

export default function TulistWorkspace() {
  const [activeTab, setActiveTab] = useState('Home');
  const [showBackstage, setShowBackstage] = useState(true);
  const [docTitle, setDocTitle] = useState('Dokumen Baru');
  const [isSaved, setIsSaved] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0 });
  const [autoAddFlexcard, setAutoAddFlexcard] = useState(true);

  const [sections, setSections] = useState<SectionWithText[]>(INITIAL_SECTIONS);
  const [activeSectionId, setActiveSectionId] = useState<string>('sec-intro');

  const [contentHeight, setContentHeight] = useState<number>(PAGE_HEIGHT_PX);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const editorsMapRef = useRef<Record<string, Editor | null>>({});
  const paperRef = useRef<HTMLDivElement | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const activeSection = sections.find((s) => s.id === activeSectionId) ?? sections[0];
  const activeEditor = editorsMapRef.current[activeSectionId] ?? null;

  const totalPages = Math.max(1, Math.ceil(contentHeight / PAGE_HEIGHT_PX));

  const [workspaceMode, setWorkspaceMode] = useState<'document' | 'flexbox'>('document');

  // Ukur tinggi aktual kertas saat isi atau jumlah flexcard berubah
  useEffect(() => {
    const el = paperRef.current;
    if (!el) return;
    
    const measure = () => {
      const naturalHeight = el.scrollHeight;
      setContentHeight(Math.max(PAGE_HEIGHT_PX, naturalHeight));
    };

    
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
   
  
  }, [sections, activeSectionId,zoom]);
//----

//---=
  // Hitung halaman aktif berdasarkan posisi scroll di area kanvas
  const handleMainScroll = () => {
    const mainEl = mainScrollRef.current;
    if (!mainEl) return;
    const scale = zoom / 100;
    const effectiveScrollTop = mainEl.scrollTop / scale;
    const detectedPage = Math.min(
      totalPages,
      Math.max(1, Math.floor(effectiveScrollTop / PAGE_HEIGHT_PX) + 1)
    );
    setCurrentPage(detectedPage);
  };

  const handleEditorReady = useCallback((id: string, editorInstance: Editor | null) => {
    editorsMapRef.current[id] = editorInstance;
  }, []);

  const handleContentChange = useCallback((id: string, html: string, plainText: string) => {
    setIsSaved(false);
    setSections((prev) =>
      prev.map((sec) => (sec.id === id ? { ...sec, html, plainText } : sec))
    );
  }, []);

  const closeContextMenu = () => {
    setContextMenu((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  };

  const addNewFlexcard = (focusAfter = true) => {
    const nextNum = sections.length + 1;
    const newId = `sec-card-${Date.now()}`;
    const inheritedAlign: FlexcardAlign = activeSection?.align ?? 'full';

    const newItem: SectionWithText = {
      id: newId,
      label: `Flexcard #${nextNum}`,
      html: '<p></p>',
      plainText: '',
      align: inheritedAlign,
    };

    setSections((prev) => [...prev, newItem]);
    setActiveSectionId(newId);
    setIsSaved(false);

    if (focusAfter) {
      setTimeout(() => {
        editorsMapRef.current[newId]?.commands.focus('end');
      }, 30);
    }
  };

  // Sisipkan pemisah halaman baru secara eksplisit (Page Break)
  const handleInsertPageBreak = () => {
    const nextNum = sections.length + 1;
    const newId = `sec-page-${Date.now()}`;
    const currentPagesNow = Math.max(1, Math.ceil((paperRef.current?.scrollHeight ?? PAGE_HEIGHT_PX) / PAGE_HEIGHT_PX));
    const targetPage = currentPagesNow + 1;
    const minTopForNextPage = (targetPage - 1) * PAGE_HEIGHT_PX + 56;

    const currentHeight = paperRef.current?.scrollHeight ?? PAGE_HEIGHT_PX;
    const spacerNeeded = Math.max(24, minTopForNextPage - currentHeight);

    const newItem: SectionWithText = {
      id: newId,
      label: `Halaman ${targetPage} • Flexcard #${nextNum}`,
      html: '<p></p>',
      plainText: '',
      align: 'full',
    };

    setContentHeight((prev) => Math.max(prev + spacerNeeded, targetPage * PAGE_HEIGHT_PX));
    setSections((prev) => [...prev, newItem]);
    setActiveSectionId(newId);
    setCurrentPage(targetPage);
    setIsSaved(false);

    setTimeout(() => {
      editorsMapRef.current[newId]?.commands.focus('end');
      mainScrollRef.current?.scrollTo({
        top: (targetPage - 1) * PAGE_HEIGHT_PX * (zoom / 100),
        behavior: 'smooth',
      });
    }, 40);
  };

  const handleAlignChange = (id: string, align: FlexcardAlign) => {
    setSections((prev) => prev.map((sec) => (sec.id === id ? { ...sec, align } : sec)));
    setIsSaved(false);
  };

  const handleSnapAllToActive = () => {
    const targetAlign: FlexcardAlign = activeSection?.align ?? 'full';
    setSections((prev) => prev.map((sec) => ({ ...sec, align: targetAlign })));
    setIsSaved(false);
  };

  const handleEditorAreaClick = (e: React.MouseEvent) => {
    closeContextMenu();
    setShowBackstage(false);

    if (workspaceMode === 'flexbox' && autoAddFlexcard) {
    e.stopPropagation();
    addNewFlexcard(true);
    }
  };

  const handleSelectSection = useCallback(
    (id: string) => {
      closeContextMenu();
      setShowBackstage(false);
      setActiveSectionId(id);

      const idx = sections.findIndex((s) => s.id === id);
      if (idx >= 0 && paperRef.current) {
        const cardTop = idx * 140;
        const pageOfCard = Math.min(totalPages, Math.max(1, Math.floor(cardTop / PAGE_HEIGHT_PX) + 1));
        setCurrentPage(pageOfCard);
      }
    },
    [sections, totalPages]
  );

  const handleOutsideCanvasClick = () => {
    closeContextMenu();
    activeEditor?.commands.blur();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const handleCopySelection = async () => {
    if (!activeEditor) return;
    const { from, to } = activeEditor.state.selection;
    const selectedText = activeEditor.state.doc.textBetween(from, to, ' ');
    if (selectedText) {
      await navigator.clipboard.writeText(selectedText);
    }
  };

  const handleCutSelection = async () => {
    if (!activeEditor) return;
    const { from, to } = activeEditor.state.selection;
    const selectedText = activeEditor.state.doc.textBetween(from, to, ' ');
    if (selectedText) {
      await navigator.clipboard.writeText(selectedText);
      activeEditor.chain().focus().deleteSelection().run();
    }
  };

  const handlePasteClipboard = async () => {
    if (!activeEditor) return;
    const text = await navigator.clipboard.readText();
    if (text) {
      activeEditor.chain().focus().insertContent(text).run();
    }
  };

  const handleDeleteActiveSection = () => {
    if (sections.length <= 1) return;
    const remaining = sections.filter((s) => s.id !== activeSectionId);
    delete editorsMapRef.current[activeSectionId];
    setSections(remaining);
    setActiveSectionId(remaining[0].id);
  };

  const insertSlashBlock = (type: 'heading' | 'list' | 'code') => {
    if (!activeEditor) return;
    const { from } = activeEditor.state.selection;
    activeEditor.chain().focus().deleteRange({ from: Math.max(1, from - 1), to: from }).run();

    if (type === 'heading') activeEditor.chain().focus().toggleHeading({ level: 2 }).run();
    if (type === 'list') activeEditor.chain().focus().toggleBulletList().run();
    if (type === 'code') activeEditor.chain().focus().toggleCodeBlock().run();
    setSlashMenuOpen(false);
  };

  const fullText = sections
    .map((s) => s.plainText ?? s.html.replace(/<[^>]+>/g, ' '))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  const wordCount = fullText ? fullText.split(' ').length : 0;
  const charCount = fullText.length;

  const pageBreakLines = Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => i + 2);
//------------------------------

// src/pages/TulistWorkspace.tsx (fungsi dorong kartu ke awal halaman berikutnya jika terbelah)
const alignCardsToPages = useCallback(() => {
  const paperEl = paperRef.current;
  if (!paperEl) return;

  const cardEls = Array.from(
    paperEl.querySelectorAll<HTMLElement>('[data-flexcard-row="true"]')
  );
  const scale = zoom / 100 || 1;

  cardEls.forEach((card) => {
    card.style.marginTop = '';
    const rect = card.getBoundingClientRect();
    const paperRect = paperEl.getBoundingClientRect();

    const topInPaper = (rect.top - paperRect.top) / scale;
    const heightInPaper = rect.height / scale;
    const bottomInPaper = topInPaper + heightInPaper;

    const startPage = Math.floor(topInPaper / PAGE_HEIGHT_PX) + 1;
    const pageEndBoundary = startPage * PAGE_HEIGHT_PX;

    // Jika kartu melewati batas bawah halaman & tingginya masih muat dalam 1 halaman penuh
    if (bottomInPaper > pageEndBoundary && heightInPaper < PAGE_HEIGHT_PX - 112) {
      const targetTop = pageEndBoundary + 48;
      const extraTop = Math.max(0, Math.round(targetTop - topInPaper));
      if (extraTop > 0) {
        card.style.marginTop = `${extraTop}px`;
      }
    }
  });

  setContentHeight(Math.max(PAGE_HEIGHT_PX, paperEl.scrollHeight));
}, [zoom]);

//------------------------------
  return (
    <div
      onClick={closeContextMenu}
      className="tulist-app flex flex-col h-screen bg-gradient-to-br from-[#dce4ee] via-[#e4ebf3] to-[#d5dfec] text-slate-800 overflow-hidden select-none font-sans"
    >
      <TulistBackstageDrawer
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        showBackstage={showBackstage}
        setShowBackstage={setShowBackstage}
        docTitle={docTitle}
        setDocTitle={setDocTitle}
        isSaved={isSaved}
        onSave={() => setIsSaved(true)}
      />

      <main
        ref={mainScrollRef}
        onScroll={handleMainScroll}
        onClick={handleOutsideCanvasClick}
        onContextMenu={handleContextMenu}
        className="tulist-main flex-1 overflow-y-auto py-5 px-4 flex flex-col items-center"
      >
        {/* Floating Pill Toolbar */}
        <div
          onClick={(e) => {
            e.stopPropagation();
            closeContextMenu();
          }}
          className="tulist-floating-pill sticky top-0 z-20 mb-5 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 backdrop-blur-xl border border-white shadow-[0_8px_28px_rgba(15,23,42,0.08)]"
        >
          <PillBtn onClick={() => activeEditor?.chain().focus().undo().run()} icon={Undo2} title="Undo" />
          <PillBtn onClick={() => activeEditor?.chain().focus().redo().run()} icon={Redo2} title="Redo" />

          <Divider />

          <button
            type="button"
            onClick={() => activeEditor?.chain().focus().toggleHeading({ level: 2 }).run()}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
          >
            <span>Block /Heading</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          <Divider />

          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleBold().run()}
            active={Boolean(activeEditor?.isActive('bold'))}
            icon={Bold}
            title="Bold"
          />
          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleItalic().run()}
            active={Boolean(activeEditor?.isActive('italic'))}
            icon={Italic}
            title="Italic"
          />
          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleUnderline().run()}
            active={Boolean(activeEditor?.isActive('underline'))}
            icon={UnderlineIcon}
            title="Underline"
          />
          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleStrike().run()}
            active={Boolean(activeEditor?.isActive('strike'))}
            icon={Strikethrough}
            title="Strikethrough"
          />
          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleCode().run()}
            active={Boolean(activeEditor?.isActive('code'))}
            icon={Code}
            title="Code"
          />
          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleBlockquote().run()}
            active={Boolean(activeEditor?.isActive('blockquote'))}
            icon={Quote}
            title="Blockquote"
          />

          <Divider />

          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleBulletList().run()}
            active={Boolean(activeEditor?.isActive('bulletList'))}
            icon={List}
            title="Bullet List"
          />
          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleOrderedList().run()}
            active={Boolean(activeEditor?.isActive('orderedList'))}
            icon={ListOrdered}
            title="Ordered List"
          />
          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleTaskList().run()}
            active={Boolean(activeEditor?.isActive('taskList'))}
            icon={CheckSquare}
            title="Task List"
          />

          <Divider />

          <PillBtn onClick={() => {}} icon={Table} title="Insert Table" />
          <PillBtn onClick={() => {}} icon={Link2} title="Link" />
          <PillBtn onClick={() => {}} icon={ImageIcon} title="Image" />

          <div className="ml-2 pl-2 border-l border-slate-200">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100/90 text-slate-600 border border-slate-200/70">
              Tiptap 3.x • Extensions Active
            </span>
          </div>
        </div>

        {/* A4 Paper Canvas */}
        <div
          ref={paperRef}
          onClick={handleEditorAreaClick}
          style={{
            transform: `scale(${zoom / 100})`,
            transformOrigin: 'top center',
            minHeight: `${totalPages * PAGE_HEIGHT_PX}px`,
          }}
          className="tulist-paper relative w-[820px] bg-white rounded-2xl shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-white px-20 py-14 select-text transition-transform"
        >
          {/* Garis Pemisah Halaman Otomatis (Halaman 2, 3, ...) */}
          {pageBreakLines.map((pageNum) => (
            <div
              key={pageNum}
              aria-hidden="true"
              style={{ top: `${(pageNum - 1) * PAGE_HEIGHT_PX}px` }}
              className="pointer-events-none absolute left-0 right-0 z-10 flex items-center gap-3 -mx-8"
            >
              <div className="flex-1 border-t-2 border-dashed border-sky-300/90" />
              <span className="px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[10px] font-semibold text-sky-700 shadow-2xs">
                Awal Halaman {pageNum}
              </span>
              <div className="flex-1 border-t-2 border-dashed border-sky-300/90" />
            </div>
          ))}

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-2 mb-6"
          >
            <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWorkspaceMode((m) => (m === 'document' ? 'flexbox' : 'document'))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-white border-slate-200 text-slate-700 text-[11px] font-medium hover:bg-slate-50 transition"
                >
                  {workspaceMode === 'document' ? 'Mode: Main Editor' : 'Mode: Flexbox'}
                </button>

                {workspaceMode === 'flexbox' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setAutoAddFlexcard((prev) => !prev)}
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
                      onClick={handleSnapAllToActive}
                      title="Ratakan semua flexcard sesuai snap blok aktif"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-sky-50/90 border-sky-200 text-sky-700 text-[11px] font-medium hover:bg-sky-100 transition"
                    >
                      <Magnet className="w-3 h-3" />
                      Snap Semua ({activeSection?.align ?? 'full'})
                    </button>
                  </>
                )}
              </div>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500">
              <Zap className="w-3 h-3 text-amber-500" />
              Hal {currentPage} / {totalPages} • Auto-save active
            </span>
          </div>

          <TulistBlockDndWrapper
            sections={sections}
            activeId={activeSectionId}
            onSelectSection={handleSelectSection}
            onAlignChange={handleAlignChange}
            onReorder={setSections}
            renderSectionContent={(item) => (
              <FlexcardEditorItem
                item={item}
                isActive={item.id === activeSectionId}
                onSelect={handleSelectSection}
                onContentChange={handleContentChange}
                onEditorReady={handleEditorReady}
                onSlashChange={setSlashMenuOpen}
              />
            )}
          />

          {slashMenuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-2 w-48 rounded-xl bg-white shadow-xl border border-slate-200/90 p-1.5 text-xs z-30"
            >
              <button
                type="button"
                onClick={() => insertSlashBlock('heading')}
                className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-100 font-medium text-slate-700"
              >
                / Heading
              </button>
              <button
                type="button"
                onClick={() => insertSlashBlock('list')}
                className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-100 font-medium text-slate-700"
              >
                / List
              </button>
              <button
                type="button"
                onClick={() => insertSlashBlock('code')}
                className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-slate-100 font-medium text-slate-700"
              >
                / Code Block
              </button>
            </div>
          )}
        </div>
      </main>

      <TulistContextMenu
        menu={contextMenu}
        onClose={closeContextMenu}
        onBold={() => activeEditor?.chain().focus().toggleBold().run()}
        onItalic={() => activeEditor?.chain().focus().toggleItalic().run()}
        onCopy={handleCopySelection}
        onCut={handleCutSelection}
        onPaste={handlePasteClipboard}
        onDeleteSection={handleDeleteActiveSection}
      />

      <footer className="tulist-footer h-8 bg-white/75 backdrop-blur-xl border-t border-white/80 px-4 flex items-center justify-between text-[11px] text-slate-600 z-30">
        <div className="flex items-center gap-3">
          <span>
            Halaman {currentPage} dari {totalPages}
          </span>
          <span className="text-slate-300">|</span>
          <span>
            {wordCount} Kata • {charCount} Karakter
          </span>
          <span className="text-slate-300">|</span>
          <span>Bahasa: Indonesia</span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-500">Tiptap Engine v3.x</span>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-slate-500">Auto-saved {zoom}%</span>
          <div className="flex items-center gap-1.5">
            <ZoomOut
              onClick={() => setZoom(Math.max(60, zoom - 10))}
              className="w-3.5 h-3.5 cursor-pointer hover:text-slate-900"
            />
            <input
              type="range"
              min="60"
              max="140"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-24 h-1 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-sky-600"
            />
            <ZoomIn
              onClick={() => setZoom(Math.min(140, zoom + 10))}
              className="w-3.5 h-3.5 cursor-pointer hover:text-slate-900"
            />
          </div>
          <span className="px-2 py-0.5 rounded bg-white/80 border border-slate-200/80 text-slate-600">
            {isSaved ? 'Tersimpan' : 'Belum disimpan'}
          </span>
        </div>
      </footer>
    </div>
  );
}