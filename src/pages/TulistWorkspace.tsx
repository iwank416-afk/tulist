// src/pages/TulistWorkspace.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { MainDocumentEditor } from '../editor/MainDocumentEditor';
import { TulistActiveImageBar } from '@/components/tulist/TulistActiveImageBar';
import { TulistActiveTableBar } from '../components/tulist/TulistActiveTableBar';
import { TulistInsertTableDialog } from '../components/tulist/TulistInsertTableDialog';
import { TulistFontControls } from '../components/tulist/TulistFontControls';
import { openTulistDocument, saveTulistDocument } from '../services/tulistFileDialog';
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
  CheckSquare,
  Table as TableIcon,
  Link2,
  ZoomIn,
  ZoomOut,
  Zap,
} from 'lucide-react';
import { TulistBackstageDrawer } from '../components/tulist/TulistBackstageDrawer';
import { PillBtn, Divider } from '../components/tulist/TulistToolbarControls';
import { TulistBlockDndWrapper } from '../components/tulist/TulistBlockDndWrapper';
import { TulistContextMenu } from '../components/tulist/TulistContextMenu';
import { FlexcardEditorItem } from '../components/flexbox/FlexcardEditorItem';
import { useFlexboxWorkspace } from '../components/flexbox/useFlexboxWorkspace';
import { FlexboxToolbar } from '../components/flexbox/FlexboxToolbar';
import { TulistImagePickerButton } from '@/components/tulist/TulistImagePickerButton';
import { TulistGlitchCaret } from '@/components/tulist/TulistGlitchCaret';
import { TulistBulletMenu } from '@/components/tulist/TulistBulletMenu';
import { TulistNumberingMenu } from '@/components/tulist/TulistNumberingMenu';
import { useActiveListKind } from '../hooks/useActiveListKind'; 


import {
  clearTempSession,
  loadTempSession,
  saveTempSession,
} from '../services/tulistTempDb';

const PAGE_HEIGHT_PX = 1080;

// ============================================================================
// KOMPONEN UTAMA: TulistWorkspace
// ============================================================================
export default function TulistWorkspace() {
  // --------------------------------------------------------------------------
  // STATE UTAMA
  // --------------------------------------------------------------------------
  const [activeTab, setActiveTab] = useState('Home');
  const [showBackstage, setShowBackstage] = useState(true);
  const [docTitle, setDocTitle] = useState('Dokumen Baru');
  const [isSaved, setIsSaved] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [slashMenuOpen, setSlashMenuOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0 });
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [workspaceMode, setWorkspaceMode] = useState<'document' | 'flexbox'>('document');
  const [isTableDialogOpen, setIsTableDialogOpen] = useState(false);
  const editorsMapRef = useRef<Record<string, Editor | null>>({});
  const paperRef = useRef<HTMLDivElement | null>(null);
  const mainScrollRef = useRef<HTMLElement | null>(null);
  const [isEditorFocused, setIsEditorFocused] = useState(false);
  const [manualPages, setManualPages] = useState<number>(1);

  // mainEditor dideklarasikan di atas agar aman dipakai ResizeObserver & callback lain
  const [mainEditor, setMainEditor] = useState<Editor | null>(null);

  const markDirty = useCallback(() => {
    setIsSaved(false);
  }, []);

  // --------------------------------------------------------------------------
  // TEMP DB SESSION REFS
  // --------------------------------------------------------------------------
  const tempDbTimerRef = useRef<number | null>(null);
  const hasHydratedTempDbRef = useRef(false);
  const isHydratingTempDbRef = useRef(false);

  //--- file & saving
  const [currentFilePath, setCurrentFilePath] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // --------------------------------------------------------------------------
  // HOOK FLEXBOX
  // --------------------------------------------------------------------------
  const {
    autoAddFlexcard,
    setAutoAddFlexcard,
    sections,
    setSections,
    activeSectionId,
    setActiveSectionId,
    activeSection,
    contentHeight,
    setContentHeight,
    totalPages: flexTotalPages,
    addNewFlexcard,
    handleAlignChange,
    handleSnapAllToActive,
    alignCardsToPages,
  } = useFlexboxWorkspace({
    pageHeightPx: PAGE_HEIGHT_PX,
    zoom,
    paperRef,
    mainScrollRef,
    editorsMapRef,
    onMarkDirty: markDirty,
  });

  const [mainDocText, setMainDocText] = useState({ html: '<p></p>', plainText: '' });

  // --------------------------------------------------------------------------
  // PENGUKURAN TINGGI KERTAS (ResizeObserver + RAF)
  // --------------------------------------------------------------------------
  const isMeasuringRef = useRef(false);
  const lastMeasuredHeightRef = useRef<number>(PAGE_HEIGHT_PX);

  const measurePaperContentHeight = useCallback(() => {
    if (isMeasuringRef.current) return;
    const paperEl = paperRef.current;
    if (!paperEl) return;

    isMeasuringRef.current = true;
    try {
      const children = Array.from(paperEl.children) as HTMLElement[];
      let maxBottom = 0;

      for (const child of children) {
        if (child.dataset.pageBreak === 'true') continue;
        const style = window.getComputedStyle(child);
        if (style.position === 'absolute') continue;

        const bottom = child.offsetTop + child.offsetHeight;
        if (bottom > maxBottom) {
          maxBottom = bottom;
        }
      }

      const proseEl = paperEl.querySelector<HTMLElement>('.ProseMirror');
      if (proseEl) {
        const paperRect = paperEl.getBoundingClientRect();
        const proseRect = proseEl.getBoundingClientRect();
        const scale = zoom / 100 || 1;
        const proseTop = (proseRect.top - paperRect.top) / scale;
        const proseBottom = proseTop + proseEl.scrollHeight;
        if (proseBottom > maxBottom) {
          maxBottom = proseBottom;
        }
      }

      // Fallback capture overflow tak terdeteksi
      const paperScrollBottom = paperEl.scrollHeight;
      if (paperScrollBottom > maxBottom) {
        maxBottom = paperScrollBottom;
      }

      const measured = Math.max(PAGE_HEIGHT_PX, Math.ceil(maxBottom + 56));
      if (Math.abs(measured - lastMeasuredHeightRef.current) > 8) {
        lastMeasuredHeightRef.current = measured;
        setContentHeight(measured);
      }
    } finally {
      requestAnimationFrame(() => {
        isMeasuringRef.current = false;
      });
    }
  }, [setContentHeight, zoom]);

  const measureRef = useRef(measurePaperContentHeight);
  useEffect(() => {
    measureRef.current = measurePaperContentHeight;
  }, [measurePaperContentHeight]);

  useEffect(() => {
    const paperEl = paperRef.current;
    if (!paperEl) return;

    const proseEl = paperEl.querySelector<HTMLElement>('.ProseMirror');
    const target = proseEl ?? paperEl;

    const rafId = requestAnimationFrame(measurePaperContentHeight);

    if (typeof ResizeObserver === 'undefined') {
      return () => cancelAnimationFrame(rafId);
    }

    const observer = new ResizeObserver(() => {
      if (isMeasuringRef.current) return;
      measurePaperContentHeight();
    });
    observer.observe(target);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [measurePaperContentHeight, workspaceMode, zoom, mainEditor]);

  // Dorong kartu ke awal halaman berikutnya hanya saat di mode flexbox
  useEffect(() => {
    if (workspaceMode !== 'flexbox') return;
    const timer = setTimeout(() => {
      alignCardsToPages();
    }, 60);
    return () => clearTimeout(timer);
  }, [workspaceMode, zoom, alignCardsToPages]);

  const measuredPages = Math.max(1, Math.ceil(contentHeight / PAGE_HEIGHT_PX));
  const totalPages = Math.max(measuredPages, flexTotalPages, manualPages);

  useEffect(() => {
    setCurrentPage((prev) => (prev > totalPages ? totalPages : prev));
  }, [totalPages]);

  // Trigger re-measure saat konten berubah
  const handleMainDocChange = useCallback((html: string, plainText: string) => {
    setIsSaved(false);
    setMainDocText({ html, plainText });
    requestAnimationFrame(() => {
      measureRef.current();
    });
  }, []);

  // --------------------------------------------------------------------------
  // SCROLL -> DETEKSI HALAMAN AKTIF
  // --------------------------------------------------------------------------
  const handleMainScroll = useCallback(() => {
    const mainEl = mainScrollRef.current;
    if (!mainEl) return;
    const scale = (zoom / 100) || 1;
    const effectiveScrollTop = mainEl.scrollTop / scale;
    const detectedPage = Math.min(
      totalPages,
      Math.max(1, Math.floor(Math.max(0, effectiveScrollTop - 80) / PAGE_HEIGHT_PX) + 1)
    );
    setCurrentPage((prev) => (prev !== detectedPage ? detectedPage : prev));
  }, [zoom, totalPages]);

  // --------------------------------------------------------------------------
  // EDITOR REGISTRY
  // --------------------------------------------------------------------------
  const [, setEditorSyncTick] = useState(0);
  const handleEditorReady = useCallback((id: string, editorInstance: Editor | null) => {
    const prev = editorsMapRef.current[id];
    if (prev === editorInstance) return;

    editorsMapRef.current[id] = editorInstance;
    if (id === 'main-doc') {
      setMainEditor(editorInstance);
    }
    setEditorSyncTick((t) => (t + 1) % 100000);
  }, []);

  const handleMainDocEditorReady = useCallback(
    (inst: Editor | null) => {
      handleEditorReady('main-doc', inst);
    },
    [handleEditorReady]
  );

  const activeEditor: Editor | null =
    workspaceMode === 'document'
      ? mainEditor ?? editorsMapRef.current['main-doc'] ?? null
      : editorsMapRef.current[activeSectionId] ?? null;
const activeListKind = useActiveListKind(activeEditor);
  // --------------------------------------------------------------------------
  // SINKRONISASI currentPage DARI POSISI CARET
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!mainEditor || workspaceMode !== 'document') return;

    const syncPageFromCaret = () => {
      const paperEl = paperRef.current;
      if (!paperEl) return;
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;

      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return;

      const paperRect = paperEl.getBoundingClientRect();
      const scale = zoom / 100 || 1;
      const caretY = (rect.top - paperRect.top) / scale;
      const pageFromCaret = Math.max(
        1,
        Math.min(totalPages, Math.floor(Math.max(0, caretY) / PAGE_HEIGHT_PX) + 1)
      );

      setCurrentPage((prev) => (prev !== pageFromCaret ? pageFromCaret : prev));
    };

    mainEditor.on('selectionUpdate', syncPageFromCaret);
    return () => {
      mainEditor.off('selectionUpdate', syncPageFromCaret);
    };
  }, [mainEditor, workspaceMode, totalPages, zoom]);

  // --------------------------------------------------------------------------
  // HANDLER KONTEN & SECTION
  // --------------------------------------------------------------------------
  const handleContentChange = useCallback(
    (id: string, html: string, plainText: string) => {
      setIsSaved(false);
      setSections((prev) =>
        prev.map((sec) => (sec.id === id ? { ...sec, html, plainText } : sec))
      );
    },
    [setSections]
  );

  // --------------------------------------------------------------------------
  // SAVE / OPEN / NEW DOCUMENT
  // --------------------------------------------------------------------------
  const handleSaveDocument = useCallback(
    async (forceDialog = false) => {
      const targetEditor = mainEditor ?? activeEditor;
      if (!targetEditor || isSaving) return;

      setIsSaving(true);
      try {
        const result = await saveTulistDocument(
          docTitle,
          targetEditor.getJSON(),
          currentFilePath,
          forceDialog
        );

        if (result.saved) {
          setCurrentFilePath(result.filePath);
          setDocTitle(result.title);
          setIsSaved(true);
        }
      } catch (error) {
        console.error('Gagal menyimpan dokumen .tulist:', error);
      } finally {
        setIsSaving(false);
      }
    },
    [mainEditor, activeEditor, isSaving, docTitle, currentFilePath]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSaveDocument(e.shiftKey);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveDocument]);

  const handleOpenDocument = useCallback(async () => {
    const targetEditor = mainEditor ?? activeEditor;
    if (!targetEditor || isSaving) return;

    try {
      const result = await openTulistDocument(docTitle);
      if (!result.opened || !result.doc) return;

      targetEditor.commands.setContent(result.doc);
      setCurrentFilePath(result.filePath);
      setDocTitle(result.title);
      setIsSaved(true);
    } catch (error) {
      console.error('Gagal membuka dokumen .tulist:', error);
    }
  }, [mainEditor, activeEditor, isSaving, docTitle]);

  const handleNewDocument = useCallback(() => {
    const targetEditor = mainEditor ?? activeEditor;
    if (targetEditor) {
      targetEditor.commands.clearContent(true);
    }

    clearTempSession();
    hasHydratedTempDbRef.current = true;
    isHydratingTempDbRef.current = false;

    setCurrentFilePath(null);
    setDocTitle('Dokumen Baru');
    setIsSaved(false);
    setCurrentPage(1);
    setManualPages(1);
    setMainDocText({ html: '<p></p>', plainText: '' });
  }, [mainEditor, activeEditor]);

  // --------------------------------------------------------------------------
  // TEMP DB SESSION
  // --------------------------------------------------------------------------
  const writeTempDbNow = useCallback(() => {
    if (!hasHydratedTempDbRef.current || isHydratingTempDbRef.current) return;

    saveTempSession({
      title: docTitle,
      filePath: currentFilePath,
      workspaceMode,
      manualPages,
      doc: mainEditor ? mainEditor.getJSON() : null,
      sections,
    });
  }, [docTitle, currentFilePath, workspaceMode, manualPages, sections, mainEditor]);
// Di TulistWorkspace.tsx (hanya saat DEV)///////
useEffect(() => {
  if (!import.meta.env.DEV) return;
  const w = window as unknown as {
    __tulistEditor?: Editor | null;
    __tulistEditorSource?: string;
  };
  w.__tulistEditor = activeEditor ?? null;
  w.__tulistEditorSource = activeEditor ? 'workspace-activeEditor' : 'null';
}, [activeEditor]);
//////////////
  // 1. Hydrate sekali saat startup / mainEditor siap
  useEffect(() => {
    if (!mainEditor || hasHydratedTempDbRef.current) return;

    hasHydratedTempDbRef.current = true;
    isHydratingTempDbRef.current = true;

    const session = loadTempSession();
    if (session) {
      setDocTitle(session.title);
      setCurrentFilePath(session.filePath);
      setWorkspaceMode(session.workspaceMode);
      setManualPages(Math.max(1, session.manualPages));

      if (Array.isArray(session.sections) && session.sections.length > 0) {
        setSections(session.sections as typeof sections);
      }

      if (session.doc) {
        mainEditor.commands.setContent(session.doc, { emitUpdate: false });
        setMainDocText({
          html: mainEditor.getHTML(),
          plainText: mainEditor.getText(),
        });
        setIsSaved(true);
      }
    }

    requestAnimationFrame(() => {
      isHydratingTempDbRef.current = false;
    });
  }, [mainEditor, setSections]);

  // 2. Auto-save ke Temp DB (debounce 400ms, skip saat hidrasi)
  useEffect(() => {
    if (!hasHydratedTempDbRef.current || isHydratingTempDbRef.current) return;

    if (tempDbTimerRef.current) {
      window.clearTimeout(tempDbTimerRef.current);
    }

    tempDbTimerRef.current = window.setTimeout(() => {
      writeTempDbNow();
    }, 400);

    return () => {
      if (tempDbTimerRef.current) {
        window.clearTimeout(tempDbTimerRef.current);
      }
    };
  }, [
    docTitle,
    currentFilePath,
    workspaceMode,
    manualPages,
    mainDocText,
    sections,
    mainEditor,
    writeTempDbNow,
  ]);

  // 3. Flush paksa saat reload / tutup tab / pindah aplikasi
  useEffect(() => {
    const handleBeforeUnload = () => {
      writeTempDbNow();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        writeTempDbNow();
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [writeTempDbNow]);

  // --------------------------------------------------------------------------
  // HELPER: INSERT PAGE BREAK AMAN
  // --------------------------------------------------------------------------
  const insertPageBreakSafe = useCallback((editor: Editor) => {
    const chainWithBreak = editor.chain().focus('end') as unknown as {
      insertPageBreak?: () => { run: () => boolean };
    };

    if (typeof chainWithBreak.insertPageBreak === 'function') {
      chainWithBreak.insertPageBreak().run();
      return;
    }

    editor
      .chain()
      .focus('end')
      .insertContent([
        { type: 'pageBreak' },
        { type: 'paragraph' },
      ])
      .run();
  }, []);

  // --------------------------------------------------------------------------
  // CONTEXT MENU & CANVAS CLICK
  // --------------------------------------------------------------------------
  const closeContextMenu = () => {
    setContextMenu((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  };

  const handleEditorAreaClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    closeContextMenu();

    if (workspaceMode === 'flexbox' && autoAddFlexcard) {
      if (!(e.target as HTMLElement).closest('[data-section-id], .ProseMirror')) {
        addNewFlexcard(true);
      }
      return;
    }

    if (workspaceMode === 'document' && mainEditor) {
      const clickedEl = e.target as HTMLElement;
      if (
        clickedEl.closest(
          '.ProseMirror, button, input, [data-node-type="page-break"], [data-page-break="true"]'
        )
      ) {
        return;
      }

      const paperEl = paperRef.current;
      if (!paperEl) return;

      const paperRect = paperEl.getBoundingClientRect();
      const scale = zoom / 100 || 1;
      const clickY = (e.clientY - paperRect.top) / scale;
      const clickedPage = Math.max(1, Math.floor(clickY / PAGE_HEIGHT_PX) + 1);

      jumpToPageAndPadEditor(clickedPage, false);
    }
  };

  const handleSelectSection = useCallback(
    (id: string) => {
      closeContextMenu();
      setShowBackstage(false);
      setIsEditorFocused(true);
      setActiveSectionId(id);

      const paperEl = paperRef.current;
      const targetEl = paperEl?.querySelector<HTMLElement>(`[data-section-id="${id}"]`);
      if (targetEl) {
        const pageOfCard = Math.min(
          totalPages,
          Math.max(1, Math.floor(targetEl.offsetTop / PAGE_HEIGHT_PX) + 1)
        );
        setCurrentPage(pageOfCard);
      }
    },
    [setActiveSectionId, totalPages]
  );

  const handleOutsideCanvasClick = (e: React.MouseEvent<HTMLElement>) => {
    closeContextMenu();
    if (!(e.target as HTMLElement).closest('.tulist-paper')) {
      setIsEditorFocused(false);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
    });
  };

  // --------------------------------------------------------------------------
  // AKSI TIPTAP DARI CONTEXT MENU
  // --------------------------------------------------------------------------
  const handleSetLink = () => {
    if (!activeEditor) return;
    const previousUrl = activeEditor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Masukkan URL tautan:', previousUrl ?? 'https://');
    if (url === null) return;
    if (url.trim() === '') {
      activeEditor.chain().focus().unsetLink().run();
      return;
    }
    activeEditor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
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

  // --------------------------------------------------------------------------
  // SLASH MENU
  // --------------------------------------------------------------------------
  const insertSlashBlock = (type: 'heading' | 'list' | 'code') => {
    if (!activeEditor) return;
    const { from } = activeEditor.state.selection;
    activeEditor
      .chain()
      .focus()
      .deleteRange({ from: Math.max(1, from - 1), to: from })
      .run();

    if (type === 'heading') activeEditor.chain().focus().toggleHeading({ level: 2 }).run();
    if (type === 'list') activeEditor.chain().focus().toggleBulletList().run();
    if (type === 'code') activeEditor.chain().focus().toggleCodeBlock().run();
    setSlashMenuOpen(false);
  };

  // --------------------------------------------------------------------------
  // STATISTIK TEKS
  // --------------------------------------------------------------------------
  const activePlainText =
    workspaceMode === 'flexbox'
      ? sections.map((s) => s.plainText ?? s.html.replace(/<[^>]+>/g, ' ')).join(' ')
      : mainDocText.plainText || mainDocText.html.replace(/<[^>]+>/g, ' ');

  const fullText = activePlainText.replace(/\s+/g, ' ').trim();
  const wordCount = fullText ? fullText.split(' ').length : 0;
  const charCount = fullText.length;

  const pageBreakLines = Array.from(
    { length: Math.max(0, totalPages - 1) },
    (_, i) => i + 2
  );

  const scaledPaperHeightPx = Math.round(totalPages * PAGE_HEIGHT_PX * (zoom / 100));

  // --------------------------------------------------------------------------
  // JUMP TO PAGE (Word-Like: 1 pageBreak nyata + <p>, bukan spam 45 paragraf)
  // --------------------------------------------------------------------------
  const jumpToPageAndPadEditor = useCallback(
    (targetPage: number, insertExplicitBreak = false) => {
      const targetEditor = mainEditor ?? activeEditor;
      if (!targetEditor || workspaceMode !== 'document') return;

      const clampedPage = Math.max(1, targetPage);
      setManualPages((prev) => Math.max(prev, clampedPage));
      setContentHeight((prev) => Math.max(prev, clampedPage * PAGE_HEIGHT_PX));
      setCurrentPage(clampedPage);

      if (insertExplicitBreak) {
        insertPageBreakSafe(targetEditor);
      } else {
        const proseEl = paperRef.current?.querySelector<HTMLElement>('.ProseMirror');
        const currentHeight = proseEl?.scrollHeight ?? 0;
        const targetMinY = (clampedPage - 1) * PAGE_HEIGHT_PX + 24;

        if (clampedPage > 1 && currentHeight < targetMinY - PAGE_HEIGHT_PX * 0.4) {
          // Halaman target masih kosong total → sisipkan pageBreak nyata + 1 paragraf
          insertPageBreakSafe(targetEditor);
        } else {
          // Fokus ke akhir dokumen agar caret masuk ke paragraf terakhir yang ada
          targetEditor.chain().focus('end').run();
        }
      }

      setIsEditorFocused(true);

      requestAnimationFrame(() => {
        const mainEl = mainScrollRef.current;
        if (!mainEl) return;
        const scale = zoom / 100 || 1;
        mainEl.scrollTo({
          top: (clampedPage - 1) * PAGE_HEIGHT_PX * scale,
          behavior: 'smooth',
        });
      });
    },
    [mainEditor, activeEditor, workspaceMode, zoom, setContentHeight, insertPageBreakSafe]
  );

  // ==========================================================================
  // RENDER
  // ==========================================================================
  const isMultiSheet = totalPages > 1;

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
        onSave={() => void handleSaveDocument(false)}
        onSaveAs={() => void handleSaveDocument(true)}
        onOpenFile={() => void handleOpenDocument()}
        onNewDocument={handleNewDocument}
      />

      <main
        ref={mainScrollRef}
        onScroll={handleMainScroll}
        onClick={handleOutsideCanvasClick}
        onContextMenu={handleContextMenu}
        className="tulist-main flex-1 min-h-0 overflow-y-auto overflow-x-hidden py-5 px-4 flex flex-col items-center"
      >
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
          <span className="h-4 w-px bg-slate-200 mx-0.5" />

          <TulistFontControls editor={activeEditor} />

          <span className="h-4 w-px bg-slate-200 mx-0.5" />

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

          <TulistBulletMenu editor={activeEditor} />
          <TulistNumberingMenu editor={activeEditor} />
          <PillBtn
            onClick={() => activeEditor?.chain().focus().toggleTaskList().run()}
            active={activeListKind === 'task'}
            icon={CheckSquare}
            title="Task List"
          />

          <Divider />

          <button
            type="button"
            title="Sisipkan Tabel (3×3)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() =>
              activeEditor
                ?.chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            }
            className="inline-flex items-center justify-center w-8 h-8 rounded-full text-slate-600 hover:bg-slate-100 transition"
          >
            <TableIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            title="Sisipkan Tabel Kustom (Jumlah Baris & Kolom)"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setIsTableDialogOpen(true)}
            className="px-1.5 py-1 text-[11px] font-medium rounded hover:bg-slate-100 text-slate-600"
          >
            +Row/Col
          </button>

          <PillBtn onClick={handleSetLink} icon={Link2} title="Link" />
          <TulistImagePickerButton editor={activeEditor} />

          <div className="ml-2 pl-2 border-l border-slate-200">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100/90 text-slate-600 border border-slate-200/70">
              Tiptap 3.x • Extensions Active
            </span>
          </div>
        </div>

        <div
          style={{ height: `${scaledPaperHeightPx}px` }}
          className="relative w-full flex justify-center shrink-0"
        >
          <div
            data-page-break="true"
            aria-hidden="true"
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center',
              width: '820px',
            }}
            className="pointer-events-none absolute flex flex-col gap-7 z-0"
          >
            {Array.from({ length: totalPages }, (_, idx) => (
              <div
                key={idx + 1}
                style={{ height: `${PAGE_HEIGHT_PX - 28}px` }}
                className="w-full rounded-2xl bg-white shadow-[0_14px_34px_rgba(15,23,42,0.10)] border border-white/90"
              />
            ))}
          </div>

          <div
            ref={paperRef}
            onClick={handleEditorAreaClick}
            style={{
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center',
              minHeight: `${totalPages * PAGE_HEIGHT_PX}px`,
            }}
            className={`tulist-paper relative w-[820px] rounded-2xl px-20 py-14 select-text transition-transform ${
              isMultiSheet
                ? 'tulist-paper--multi-sheet'
                : 'bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)] border border-white'
            }`}
          >
            <TulistGlitchCaret
              editor={activeEditor}
              paperRef={paperRef}
              zoom={zoom}
              isFocused={isEditorFocused}
            />

            {pageBreakLines.map((pageNum) => {
              const isNearCurrentPage = currentPage === pageNum || currentPage === pageNum - 1;

              return (
                <div
                  key={pageNum}
                  data-page-break="true"
                  aria-hidden="true"
                  style={{ top: `${(pageNum - 1) * PAGE_HEIGHT_PX}px` }}
                  className={`tulist-page-break ${isNearCurrentPage ? 'tulist-page-break--active' : ''}`}
                >
                  <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-500">
                    Akhir Hal {pageNum - 1}
                  </span>
                  <div className="tulist-page-break__line" />
                  <span className="tulist-page-break__pill px-2.5 py-0.5 rounded-full bg-sky-50 border border-sky-200 text-[10px] font-semibold text-sky-700 shadow-2xs">
                    Awal Halaman {pageNum}
                  </span>
                  <div className="tulist-page-break__line" />
                </div>
              );
            })}

            <div
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-between gap-2 mb-6 relative z-20"
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    closeContextMenu();
                    setSlashMenuOpen(false);
                    setIsTableDialogOpen(false);
                    setWorkspaceMode((m) => (m === 'document' ? 'flexbox' : 'document'));
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border bg-white border-slate-200 text-slate-700 text-[11px] font-medium hover:bg-slate-50 transition"
                >
                  {workspaceMode === 'document' ? 'Mode: Main Editor' : 'Mode: Flexbox'}
                </button>

                {workspaceMode === 'flexbox' && (
                  <FlexboxToolbar
                    autoAddFlexcard={autoAddFlexcard}
                    onToggleAutoAdd={() => setAutoAddFlexcard((prev) => !prev)}
                    onSnapAll={handleSnapAllToActive}
                    activeAlign={activeSection?.align ?? 'full'}
                  />
                )}

                <button
                  type="button"
                  onClick={() => jumpToPageAndPadEditor(totalPages + 1, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border bg-sky-50 border-sky-200 text-sky-700 text-[11px] font-medium hover:bg-sky-100 transition"
                >
                  + Halaman
                </button>
              </div>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-200/80 text-[11px] text-slate-500">
                <Zap className="w-3 h-3 text-amber-500" />
                Hal {currentPage} / {totalPages} • Auto-save active
              </span>
            </div>

            {workspaceMode === 'flexbox' ? (
              <TulistBlockDndWrapper
                sections={sections}
                activeId={activeSectionId}
                onSelectSection={handleSelectSection}
                onAlignChange={handleAlignChange}
                onReorder={(next) => {
                  setSections((prev) =>
                    next.map((n) => {
                      const old = prev.find((p) => p.id === n.id);
                      return old ? { ...old, ...n } : (n as typeof prev[number]);
                    })
                  );
                }}
                renderSectionContent={(item) => (
                  <div data-section-id={item.id}>
                    <FlexcardEditorItem
                      item={item}
                      isActive={item.id === activeSectionId}
                      onSelect={handleSelectSection}
                      onContentChange={handleContentChange}
                      onEditorReady={handleEditorReady}
                      onSlashChange={setSlashMenuOpen}
                    />
                  </div>
                )}
              />
            ) : (
              <>
                <TulistActiveImageBar
                  editor={activeEditor}
                  paperRef={paperRef}
                  zoom={zoom}
                />

                <TulistInsertTableDialog
                    editor={activeEditor}
                    open={isTableDialogOpen}
                    onClose={() => setIsTableDialogOpen(false)}
                  />
                <TulistActiveTableBar
                  editor={activeEditor}
                  paperRef={paperRef}
                  zoom={zoom}
                />

                <MainDocumentEditor
                  onEditorReady={handleMainDocEditorReady}
                  onContentChange={handleMainDocChange}
                  onSlashChange={setSlashMenuOpen}
                  onFocusEditor={() => {
                    closeContextMenu();
                    setShowBackstage(false);
                    setIsEditorFocused(true);
                  }}
                />
              </>
            )}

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
            {isSaving ? 'Menyimpan...' : isSaved ? 'Tersimpan' : 'Belum disimpan'}
          </span>
        </div>
      </footer>
    </div>
  );
}