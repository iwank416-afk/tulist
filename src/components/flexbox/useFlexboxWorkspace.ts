// src/components/flexbox/useFlexboxWorkspace.ts
import { useState, useCallback, useRef, RefObject } from 'react';
import type { Editor } from '@tiptap/react';
import type { DocSectionItem, FlexcardAlign } from '../tulist/TulistBlockDndWrapper';

export interface SectionWithText extends DocSectionItem {
  plainText?: string;
}

const INITIAL_SECTIONS: SectionWithText[] = [
  {
    id: 'sec-intro',
    label: 'Flexcard #1',
    html: '<p></p>',
    plainText: '',
    align: 'full',
  },
];

interface UseFlexboxWorkspaceParams {
  pageHeightPx: number;
  zoom: number;
  paperRef: RefObject<HTMLDivElement | null>;
  mainScrollRef: RefObject<HTMLElement | null>;
  editorsMapRef: React.MutableRefObject<Record<string, Editor | null>>;
  onMarkDirty: () => void;
}

export function useFlexboxWorkspace({
  pageHeightPx,
  zoom,
  paperRef,
  mainScrollRef,
  editorsMapRef,
  onMarkDirty,
}: UseFlexboxWorkspaceParams) {
  const [autoAddFlexcard, setAutoAddFlexcard] = useState(true);
  const [sections, setSections] = useState<SectionWithText[]>(INITIAL_SECTIONS);
  const [activeSectionId, setActiveSectionId] = useState<string>('sec-intro');
  const [contentHeight, setContentHeight] = useState<number>(pageHeightPx);

  const newlyAddedIdRef = useRef<string | null>(null);

  const activeSection = sections.find((s) => s.id === activeSectionId) ?? sections[0];
  const activeEditor = editorsMapRef.current[activeSectionId] ?? null;
  const totalPages = Math.max(1, Math.ceil(contentHeight / pageHeightPx));

  const addNewFlexcard = useCallback(
    (focusAfter = true) => {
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

      newlyAddedIdRef.current = newId;
      setSections((prev) => [...prev, newItem]);
      setActiveSectionId(newId);
      onMarkDirty();

      if (focusAfter) {
        setTimeout(() => {
          editorsMapRef.current[newId]?.commands.focus('end');
        }, 30);
      }
    },
    [activeSection?.align, editorsMapRef, onMarkDirty, sections.length]
  );

  const handleAlignChange = useCallback(
    (id: string, align: FlexcardAlign) => {
      setSections((prev) => prev.map((sec) => (sec.id === id ? { ...sec, align } : sec)));
      onMarkDirty();
    },
    [onMarkDirty]
  );

  const handleSnapAllToActive = useCallback(() => {
    const targetAlign: FlexcardAlign = activeSection?.align ?? 'full';
    setSections((prev) => prev.map((sec) => ({ ...sec, align: targetAlign })));
    onMarkDirty();
  }, [activeSection?.align, onMarkDirty]);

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

      const startPage = Math.floor(topInPaper / pageHeightPx) + 1;
      const pageEndBoundary = startPage * pageHeightPx;

      if (bottomInPaper > pageEndBoundary && heightInPaper < pageHeightPx - 112) {
        const targetTop = pageEndBoundary + 48;
        const extraTop = Math.max(0, Math.round(targetTop - topInPaper));
        if (extraTop > 0) {
          card.style.marginTop = `${extraTop}px`;
        }
      }
    });

    setContentHeight(Math.max(pageHeightPx, paperEl.scrollHeight));
  }, [pageHeightPx, paperRef, zoom]);

  const scrollToFlexSection = useCallback(
    (id: string) => {
      setActiveSectionId(id);
      setTimeout(() => {
        const el = mainScrollRef.current?.querySelector(
          `[data-section-id="${id}"]`
        ) as HTMLElement | null;
        el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 20);
    },
    [mainScrollRef]
  );

  return {
    autoAddFlexcard,
    setAutoAddFlexcard,
    sections,
    setSections,
    activeSectionId,
    setActiveSectionId,
    activeSection,
    activeEditor,
    contentHeight,
    setContentHeight,
    totalPages,
    newlyAddedIdRef,
    addNewFlexcard,
    handleAlignChange,
    handleSnapAllToActive,
    alignCardsToPages,
    scrollToFlexSection,
  };
}