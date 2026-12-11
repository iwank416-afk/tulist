import { useCallback, useEffect, useRef, useState } from "react"
import { EditorContent, EditorContext, useEditor } from "@tiptap/react"

// --- Tiptap Core Extensions ---
import { StarterKit } from "@tiptap/starter-kit"
import { Image } from "@tiptap/extension-image"
import { TaskItem, TaskList } from "@tiptap/extension-list"
import { TextAlign } from "@tiptap/extension-text-align"
import { Typography } from "@tiptap/extension-typography"
import { Highlight } from "@tiptap/extension-highlight"
import { Subscript } from "@tiptap/extension-subscript"
import { Superscript } from "@tiptap/extension-superscript"
import { FindAndReplace } from "@tiptap/extension-find-and-replace"
import { Selection } from "@tiptap/extensions"

// --- UI Primitives ---
import { Button } from "@/components/tiptap-ui-primitive/button"
import { Spacer } from "@/components/tiptap-ui-primitive/spacer"
import {
  Toolbar,
  ToolbarGroup,
  ToolbarSeparator,
} from "@/components/tiptap-ui-primitive/toolbar"

// --- Tiptap Node ---
import { ImageUploadNode } from "@/components/tiptap-node/image-upload-node/image-upload-node-extension"
import { HorizontalRule } from "@/components/tiptap-node/horizontal-rule-node/horizontal-rule-node-extension"
import "@/components/tiptap-node/blockquote-node/blockquote-node.scss"
import "@/components/tiptap-node/code-block-node/code-block-node.scss"
import "@/components/tiptap-node/horizontal-rule-node/horizontal-rule-node.scss"
import "@/components/tiptap-node/list-node/list-node.scss"
import "@/components/tiptap-node/image-node/image-node.scss"
import "@/components/tiptap-node/heading-node/heading-node.scss"
import "@/components/tiptap-node/paragraph-node/paragraph-node.scss"

// --- Tiptap UI ---
import { HeadingDropdownMenu } from "@/components/tiptap-ui/heading-dropdown-menu"
import { ImageUploadButton } from "@/components/tiptap-ui/image-upload-button"
import { ListDropdownMenu } from "@/components/tiptap-ui/list-dropdown-menu"
import { BlockquoteButton } from "@/components/tiptap-ui/blockquote-button"
import { CodeBlockButton } from "@/components/tiptap-ui/code-block-button"
import {
  ColorHighlightPopover,
  ColorHighlightPopoverContent,
  ColorHighlightPopoverButton,
} from "@/components/tiptap-ui/color-highlight-popover"
import {
  LinkPopover,
  LinkContent,
  LinkButton,
} from "@/components/tiptap-ui/link-popover"
import { MarkButton } from "@/components/tiptap-ui/mark-button"
import { TextAlignButton } from "@/components/tiptap-ui/text-align-button"
import { UndoRedoButton } from "@/components/tiptap-ui/undo-redo-button"
import {
  SearchAndReplace,
  SearchAndReplaceButton,
} from "@/components/tiptap-ui/search-and-replace"

// --- Icons ---
import { ArrowLeftIcon } from "@/components/tiptap-icons/arrow-left-icon"
import { HighlighterIcon } from "@/components/tiptap-icons/highlighter-icon"
import { LinkIcon } from "@/components/tiptap-icons/link-icon"

// --- Hooks ---
import { useIsBreakpoint } from "@/hooks/use-is-breakpoint"
import { useCursorVisibility } from "@/hooks/use-cursor-visibility"

// --- Components ---
import { ThemeToggle } from "@/components/tiptap-templates/simple/theme-toggle"

// --- Lib ---
import { handleImageUpload, MAX_FILE_SIZE } from "@/lib/tiptap-utils"
import { saveDocument, saveDocumentSilent, openDocument } from "@/lib/fileSystem"

// --- Styles ---
import "@/components/tiptap-templates/simple/simple-editor.scss"
import "@/App.css"

import content from "@/components/tiptap-templates/simple/data/content.json"

type RibbonTab = "file" | "home" | "insert" | "page layout" | "review" | "view"

interface RecentFileItem {
  filePath: string
  name: string
  updatedAt: string
}

const RECENT_FILES_KEY = "tulist_recent_files_v1"
const MAX_RECENT_FILES = 6

const SEARCH_AND_REPLACE_SCROLL_OPTIONS: ScrollIntoViewOptions = {
  block: "center",
}

const TABS: { key: RibbonTab; label: string }[] = [
  { key: "file", label: "File" },
  { key: "home", label: "Home" },
  { key: "insert", label: "Insert" },
  { key: "page layout", label: "Page Layout" },
  { key: "review", label: "Review" },
  { key: "view", label: "View" },
]

function extractFileName(filePath: string): string {
  return filePath.split("\\").pop()?.split("/").pop() || filePath
}

function loadRecentFiles(): RecentFileItem[] {
  try {
    const raw = window.localStorage.getItem(RECENT_FILES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function persistRecentFiles(items: RecentFileItem[]): void {
  try {
    window.localStorage.setItem(RECENT_FILES_KEY, JSON.stringify(items))
  } catch {
    // Abaikan jika storage penuh atau tidak tersedia
  }
}

interface TabToolbarProps {
  activeTab: RibbonTab
  isMobile: boolean
  isWideLayout: boolean
  isSearchAndReplaceOpen: boolean
  searchAndReplaceButtonRef: React.RefObject<HTMLButtonElement | null>
  onHighlighterClick: () => void
  onLinkClick: () => void
  onSearchAndReplaceClick: () => void
  onToggleWideLayout: () => void
  onPrint: () => void
  onOpen: () => void
  onSave: () => void
  onNew: () => void
  onConvertPdf: () => void
}

const TabToolbarContent = ({
  activeTab,
  isMobile,
  isWideLayout,
  isSearchAndReplaceOpen,
  searchAndReplaceButtonRef,
  onHighlighterClick,
  onLinkClick,
  onSearchAndReplaceClick,
  onToggleWideLayout,
  onPrint,
  onOpen,
  onSave,
  onNew,
  onConvertPdf,
}: TabToolbarProps) => {
  if (activeTab === "file") {
    return (
      <ToolbarGroup>
        <Button variant="ghost" onClick={onNew} title="Dokumen Baru">
          Baru
        </Button>
        <Button variant="ghost" onClick={onOpen} title="Buka (Ctrl+O)">
          Buka
        </Button>
        <Button variant="ghost" onClick={onSave} title="Simpan (Ctrl+S)">
          Simpan
        </Button>
        <Button variant="ghost" onClick={onPrint} title="Cetak / Simpan PDF">
          Cetak / PDF
        </Button>
        <Button
          variant="ghost"
          onClick={onConvertPdf}
          title="Konversi PDF ke Dokumen Tulist"
        >
          PDF → Tulist
        </Button>
      </ToolbarGroup>
    )
  }

  if (activeTab === "insert") {
    return (
      <>
        <ToolbarGroup>
          {!isMobile ? <LinkPopover /> : <LinkButton onClick={onLinkClick} />}
          <ImageUploadButton text="Gambar" />
        </ToolbarGroup>
        <ToolbarGroup>
          <ListDropdownMenu modal={false} types={["bulletList", "orderedList", "taskList"]} />
          <BlockquoteButton />
          <CodeBlockButton />
        </ToolbarGroup>
      </>
    )
  }

  if (activeTab === "page layout") {
    return (
      <>
        <ToolbarGroup>
          <Button variant="ghost" onClick={onToggleWideLayout}>
            {isWideLayout ? "Lebar: Normal (A4)" : "Lebar: Wide"}
          </Button>
          <Button variant="ghost" onClick={onPrint}>
            Cetak Halaman
          </Button>
        </ToolbarGroup>
        <ToolbarGroup>
          <TextAlignButton align="left" />
          <TextAlignButton align="center" />
          <TextAlignButton align="right" />
          <TextAlignButton align="justify" />
        </ToolbarGroup>
      </>
    )
  }

  if (activeTab === "review") {
    return (
      <ToolbarGroup>
        <SearchAndReplaceButton
          ref={searchAndReplaceButtonRef}
          aria-expanded={isSearchAndReplaceOpen}
          data-active-state={isSearchAndReplaceOpen ? "on" : "off"}
          onClick={onSearchAndReplaceClick}
        />
      </ToolbarGroup>
    )
  }

  if (activeTab === "view") {
    return (
      <>
        <ToolbarGroup>
          <Button variant="ghost" onClick={onToggleWideLayout}>
            {isWideLayout ? "Mode Kertas Standar" : "Mode Lebar"}
          </Button>
        </ToolbarGroup>
        <ToolbarGroup>
          <ThemeToggle />
        </ToolbarGroup>
      </>
    )
  }

  return (
    <>
      <ToolbarGroup>
        <Button variant="ghost" onClick={onNew} title="Dokumen Baru">
          Baru
        </Button>
        <Button variant="ghost" onClick={onOpen} title="Buka (Ctrl+O)">
          Buka
        </Button>
        <Button variant="ghost" onClick={onSave} title="Simpan (Ctrl+S)">
          Simpan
        </Button>
      </ToolbarGroup>

      <ToolbarGroup>
        <UndoRedoButton action="undo" />
        <UndoRedoButton action="redo" />
      </ToolbarGroup>

      <ToolbarGroup>
        <HeadingDropdownMenu modal={false} levels={[1, 2, 3, 4]} />
        <MarkButton type="bold" />
        <MarkButton type="italic" />
        <MarkButton type="underline" />
        <MarkButton type="strike" />
        <MarkButton type="code" />
        {!isMobile ? (
          <ColorHighlightPopover />
        ) : (
          <ColorHighlightPopoverButton onClick={onHighlighterClick} />
        )}
      </ToolbarGroup>

      <ToolbarGroup>
        <ListDropdownMenu modal={false} types={["bulletList", "orderedList", "taskList"]} />
        <BlockquoteButton />
        <CodeBlockButton />
      </ToolbarGroup>

      <ToolbarGroup>
        <TextAlignButton align="left" />
        <TextAlignButton align="center" />
        <TextAlignButton align="right" />
        <TextAlignButton align="justify" />
      </ToolbarGroup>

      <ToolbarGroup>
        {!isMobile ? <LinkPopover /> : <LinkButton onClick={onLinkClick} />}
        <ImageUploadButton text="Gambar" />
        <MarkButton type="superscript" />
        <MarkButton type="subscript" />
      </ToolbarGroup>

      <Spacer />

      <ToolbarGroup>
        <SearchAndReplaceButton
          ref={searchAndReplaceButtonRef}
          aria-expanded={isSearchAndReplaceOpen}
          data-active-state={isSearchAndReplaceOpen ? "on" : "off"}
          onClick={onSearchAndReplaceClick}
        />
        <ThemeToggle />
      </ToolbarGroup>
    </>
  )
}

const MobileToolbarContent = ({
  type,
  onBack,
}: {
  type: "highlighter" | "link"
  onBack: () => void
}) => (
  <>
    <ToolbarGroup>
      <Button variant="ghost" onClick={onBack}>
        <ArrowLeftIcon className="tiptap-button-icon" />
        {type === "highlighter" ? (
          <HighlighterIcon className="tiptap-button-icon" />
        ) : (
          <LinkIcon className="tiptap-button-icon" />
        )}
      </Button>
    </ToolbarGroup>

    <ToolbarSeparator />

    {type === "highlighter" ? <ColorHighlightPopoverContent /> : <LinkContent />}
  </>
)

interface HoverInfoState {
  text: string
  x: number
  y: number
}

const FileHubFlexCards = ({
  recentFiles,
  onNew,
  onOpen,
  onSave,
  onPrint,
  onConvertPdf,
  onOpenRecent,
  onClearRecent,
}: {
  recentFiles: RecentFileItem[]
  onNew: () => void
  onOpen: () => void
  onSave: () => void
  onPrint: () => void
  onConvertPdf: () => void
  onOpenRecent: (item: RecentFileItem) => void
  onClearRecent: () => void
}) => {
  const [hoverInfo, setHoverInfo] = useState<HoverInfoState | null>(null)

  const showHover = (text: string, e: React.MouseEvent<HTMLElement>) => {
    setHoverInfo({
      text,
      x: Math.min(e.clientX + 12, window.innerWidth - 300),
      y: Math.min(e.clientY + 14, window.innerHeight - 80),
    })
  }

  const moveHover = (e: React.MouseEvent<HTMLElement>) => {
    setHoverInfo((prev) =>
      prev
        ? {
            ...prev,
            x: Math.min(e.clientX + 12, window.innerWidth - 300),
            y: Math.min(e.clientY + 14, window.innerHeight - 80),
          }
        : null
    )
  }

  const hideHover = () => setHoverInfo(null)

  return (
    <section
      className="wp-file-hub"
      aria-label="Menu File & Recent Documents"
      onMouseLeave={hideHover}
    >
      <div className="wp-file-section">
        <p className="wp-file-section-title">Aksi Dokumen & Konversi</p>
        <div className="wp-flex-cards">
          <button
            type="button"
            className="wp-flex-card"
            onClick={onNew}
            onMouseEnter={(e) =>
              showHover("Buat dokumen white paper kosong baru", e)
            }
            onMouseMove={moveHover}
            onMouseLeave={hideHover}
          >
            <div className="wp-flex-card-top">
              <span className="wp-flex-card-title">Dokumen Baru</span>
              <span className="wp-flex-card-badge">New</span>
            </div>
          </button>

          <button
            type="button"
            className="wp-flex-card"
            onClick={onOpen}
            onMouseEnter={(e) =>
              showHover("Buka file dokumen dari penyimpanan lokal (Ctrl+O)", e)
            }
            onMouseMove={moveHover}
            onMouseLeave={hideHover}
          >
            <div className="wp-flex-card-top">
              <span className="wp-flex-card-title">Buka File</span>
              <span className="wp-flex-card-badge">Open</span>
            </div>
          </button>

          <button
            type="button"
            className="wp-flex-card"
            onClick={onSave}
            onMouseEnter={(e) =>
              showHover("Simpan dokumen ke disk dan aktifkan autosave (Ctrl+S)", e)
            }
            onMouseMove={moveHover}
            onMouseLeave={hideHover}
          >
            <div className="wp-flex-card-top">
              <span className="wp-flex-card-title">Simpan</span>
              <span className="wp-flex-card-badge">Save</span>
            </div>
          </button>

          <button
            type="button"
            className="wp-flex-card"
            onClick={onPrint}
            onMouseEnter={(e) =>
              showHover("Cetak halaman atau simpan sebagai PDF", e)
            }
            onMouseMove={moveHover}
            onMouseLeave={hideHover}
          >
            <div className="wp-flex-card-top">
              <span className="wp-flex-card-title">Cetak / PDF</span>
              <span className="wp-flex-card-badge">Print</span>
            </div>
          </button>

          <button
            type="button"
            className="wp-flex-card"
            onClick={onConvertPdf}
            onMouseEnter={(e) =>
              showHover("Rencana fitur: konversi file PDF menjadi blok dokumen Tulist", e)
            }
            onMouseMove={moveHover}
            onMouseLeave={hideHover}
          >
            <div className="wp-flex-card-top">
              <span className="wp-flex-card-title">PDF → Tulist</span>
              <span className="wp-flex-card-badge is-accent">Soon</span>
            </div>
          </button>
        </div>
      </div>

      <div className="wp-file-section">
        <div className="wp-file-section-header">
          <p className="wp-file-section-title">Recent Files</p>
          {recentFiles.length > 0 && (
            <button
              type="button"
              className="wp-link-btn"
              onClick={onClearRecent}
            >
              Hapus Riwayat
            </button>
          )}
        </div>

        {recentFiles.length === 0 ? (
          <p className="wp-empty-text">Belum ada riwayat dokumen.</p>
        ) : (
          <div className="wp-flex-cards">
            {recentFiles.map((item) => (
              <button
                key={item.filePath}
                type="button"
                className="wp-flex-card"
                onClick={() => onOpenRecent(item)}
                onMouseEnter={(e) =>
                  showHover(`${item.filePath} (${item.updatedAt})`, e)
                }
                onMouseMove={moveHover}
                onMouseLeave={hideHover}
              >
                <div className="wp-flex-card-top">
                  <span className="wp-flex-card-title">{item.name}</span>
                  <span className="wp-flex-card-badge">{item.updatedAt}</span>
                </div>
                <span className="wp-flex-card-sub">{item.filePath}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {hoverInfo && (
        <div
          className="wp-hover-info"
          style={{ left: `${hoverInfo.x}px`, top: `${hoverInfo.y}px` }}
        >
          {hoverInfo.text}
        </div>
      )}
    </section>
  )
}
const EditorTabs = ({
  activeTab,
  setActiveTab,
  statusText,
}: {
  activeTab: RibbonTab
  setActiveTab: (tab: RibbonTab) => void
  statusText: string
}) => {
  return (
    <div className="wp-tabs-bar">
      <div className="wp-tabs-list">
        {TABS.map((tab) => (
          <div
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`wp-tab-item ${activeTab === tab.key ? "is-active" : ""}`}
          >
            {tab.label}
          </div>
        ))}
      </div>
      <div className="wp-status-text">{statusText}</div>
    </div>
  )
}

export function SimpleEditor() {
  const isMobile = useIsBreakpoint()
  const [mobileView, setMobileView] = useState<"main" | "highlighter" | "link">("main")
  const [isSearchAndReplaceOpen, setIsSearchAndReplaceOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<RibbonTab>("home")
  const [isWideLayout, setIsWideLayout] = useState(false)
  const [recentFiles, setRecentFiles] = useState<RecentFileItem[]>(() =>
    loadRecentFiles()
  )

  const toolbarRef = useRef<HTMLDivElement>(null)
  const searchAndReplaceButtonRef = useRef<HTMLButtonElement>(null)

  const [currentPath, setCurrentPath] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
    }
  }, [])

  const pushRecentFile = useCallback((filePath: string) => {
    const now = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    })
    const entry: RecentFileItem = {
      filePath,
      name: extractFileName(filePath),
      updatedAt: now,
    }

    setRecentFiles((prev) => {
      const filtered = prev.filter((item) => item.filePath !== filePath)
      const next = [entry, ...filtered].slice(0, MAX_RECENT_FILES)
      persistRecentFiles(next)
      return next
    })
  }, [])

  const handleClearRecent = useCallback(() => {
    setRecentFiles([])
    persistRecentFiles([])
  }, [])

  const editor = useEditor({
    immediatelyRender: false,
    editorProps: {
      attributes: {
        autocomplete: "off",
        autocorrect: "off",
        autocapitalize: "off",
        "aria-label": "Main content area, start typing to enter text.",
        class: "simple-editor",
      },
    },
    extensions: [
      StarterKit.configure({
        horizontalRule: false,
        link: { openOnClick: false, enableClickSelection: true },
      }),
      HorizontalRule,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Highlight.configure({ multicolor: true }),
      Image,
      Typography,
      Superscript,
      Subscript,
      Selection,
      FindAndReplace.configure({ searchDebounceMs: 500, injectCSS: false }),
      ImageUploadNode.configure({
        accept: "image/*",
        maxSize: MAX_FILE_SIZE,
        limit: 3,
        upload: handleImageUpload,
        onError: (error) => console.error("Upload failed:", error),
      }),
    ],
    content,
    onUpdate: ({ editor: activeEditor }) => {
      if (!currentPath) return

      setIsSaving(true)
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)

      saveTimeoutRef.current = setTimeout(async () => {
        await saveDocumentSilent(currentPath, activeEditor.getHTML())
        setIsSaving(false)
      }, 1500)
    },
  })

  useEffect(() => {
    if (currentPath) {
      document.title = `${extractFileName(currentPath)} - Tulist`
    } else {
      document.title = "Tulist - Dokumen Baru"
    }
  }, [currentPath])

  const handleSave = useCallback(async () => {
    if (!editor) return
    const html = editor.getHTML()

    if (!currentPath) {
      const path = await saveDocument(html)
      if (path) {
        setCurrentPath(path)
        pushRecentFile(path)
      }
    } else {
      await saveDocumentSilent(currentPath, html)
      pushRecentFile(currentPath)
      alert("Dokumen berhasil disimpan!")
    }
  }, [editor, currentPath, pushRecentFile])

  const handleOpen = useCallback(async () => {
    if (!editor) return
    const result = await openDocument()
    if (result) {
      editor.commands.setContent(result.content)
      setCurrentPath(result.filePath)
      pushRecentFile(result.filePath)
      setActiveTab("home")
    }
  }, [editor, pushRecentFile])

  const handleOpenRecent = useCallback(
    async (item: RecentFileItem) => {
      if (!editor) return
      // Jika fileSystem.ts Anda sudah punya fungsi baca by path, panggil di sini.
      // Fallback aman ke openDocument() bila belum tersedia.
      const result = await openDocument()
      if (result) {
        editor.commands.setContent(result.content)
        setCurrentPath(result.filePath)
        pushRecentFile(result.filePath)
        setActiveTab("home")
      } else {
        setCurrentPath(item.filePath)
      }
    },
    [editor, pushRecentFile]
  )

  const handleNew = useCallback(() => {
    if (
      editor &&
      window.confirm("Buat dokumen baru? Perubahan yang belum disimpan akan hilang.")
    ) {
      editor.commands.setContent("<h1>Dokumen Baru</h1><p>Mulai menulis...</p>")
      setCurrentPath(null)
      setActiveTab("home")
    }
  }, [editor])

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  const handleConvertPdf = useCallback(() => {
    alert(
      "Fitur Convert PDF → Tulist disiapkan untuk tahap berikutnya (ekstraksi teks/halaman PDF ke blok editor Tulist)."
    )
  }, [])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault()
        handleSave()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleSave])

  const rect = useCursorVisibility({
    editor,
    overlayHeight: toolbarRef.current?.getBoundingClientRect().height ?? 0,
  })

  useEffect(() => {
    if (!isMobile && mobileView !== "main") {
      setMobileView("main")
    }
  }, [isMobile, mobileView])

  const openSearchAndReplace = useCallback(() => {
    setMobileView("main")
    setIsSearchAndReplaceOpen(true)
  }, [])

  const closeSearchAndReplace = useCallback(() => {
    setIsSearchAndReplaceOpen(false)
    searchAndReplaceButtonRef.current?.focus()
  }, [])

  const toggleSearchAndReplace = useCallback(() => {
    if (isSearchAndReplaceOpen) {
      closeSearchAndReplace()
      return
    }
    openSearchAndReplace()
  }, [closeSearchAndReplace, isSearchAndReplaceOpen, openSearchAndReplace])

  const statusText = isSaving
    ? "Menyimpan..."
    : currentPath
      ? "Autosave aktif"
      : "Belum disimpan"

  return (
    <div className="simple-editor-wrapper">
      <EditorTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        statusText={statusText}
      />

      <EditorContext.Provider value={{ editor }}>
        <Toolbar ref={toolbarRef} className="toolbar-libre-style">
          {mobileView === "main" ? (
            <TabToolbarContent
              activeTab={activeTab}
              isMobile={isMobile}
              isWideLayout={isWideLayout}
              isSearchAndReplaceOpen={isSearchAndReplaceOpen}
              searchAndReplaceButtonRef={searchAndReplaceButtonRef}
              onHighlighterClick={() => setMobileView("highlighter")}
              onLinkClick={() => setMobileView("link")}
              onSearchAndReplaceClick={toggleSearchAndReplace}
              onToggleWideLayout={() => setIsWideLayout((prev) => !prev)}
              onPrint={handlePrint}
              onOpen={handleOpen}
              onSave={handleSave}
              onNew={handleNew}
              onConvertPdf={handleConvertPdf}
            />
          ) : (
            <MobileToolbarContent
              type={mobileView === "highlighter" ? "highlighter" : "link"}
              onBack={() => setMobileView("main")}
            />
          )}
        </Toolbar>

        {activeTab === "file" && (
          <FileHubFlexCards
            recentFiles={recentFiles}
            onNew={handleNew}
            onOpen={handleOpen}
            onSave={handleSave}
            onPrint={handlePrint}
            onConvertPdf={handleConvertPdf}
            onOpenRecent={handleOpenRecent}
            onClearRecent={handleClearRecent}
          />
        )}

        <div className="workspace-area">
          <div
            className={`paper-container ${isWideLayout ? "is-wide-layout" : ""}`}
          >
            <SearchAndReplace
              className="simple-editor-search-and-replace"
              open={isSearchAndReplaceOpen}
              onOpen={openSearchAndReplace}
              onClose={closeSearchAndReplace}
              scrollIntoViewOptions={SEARCH_AND_REPLACE_SCROLL_OPTIONS}
            />
            <EditorContent
              editor={editor}
              role="presentation"
              className="simple-editor-content"
            />
          </div>
        </div>
      </EditorContext.Provider>
    </div>
  )
}