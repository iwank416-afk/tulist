// src/components/tulist/TulistActiveImageBar.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { NodeSelection } from '@tiptap/pm/state';
import {
  Crop,
  AlignJustify,
  ArrowUpFromLine,
  ArrowDownFromLine,
  RotateCcw,
  MoveDiagonal2,
  Menu,
  AlignLeft,
  AlignRight,
} from 'lucide-react';

export type ImageLayoutMode =
  | 'inline'
  | 'square-left'
  | 'square-right'
  | 'above'
  | 'below';

export interface ImageCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ImageAttrs {
  src?: string;
  width?: number | null;
  height?: number | null;
  layoutMode?: ImageLayoutMode;
  cropRect?: ImageCropRect;
}

interface TulistActiveImageBarProps {
  editor: Editor | null;
  paperRef?: React.RefObject<HTMLDivElement | null>;
  zoom?: number;
}

const DEFAULT_CROP: ImageCropRect = { x: 0, y: 0, width: 100, height: 100 };

function parseCropRect(raw: unknown): ImageCropRect {
  if (!raw) return DEFAULT_CROP;
  if (typeof raw === 'string') {
    try {
      return { ...DEFAULT_CROP, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_CROP;
    }
  }
  if (typeof raw === 'object') {
    return { ...DEFAULT_CROP, ...(raw as Partial<ImageCropRect>) };
  }
  return DEFAULT_CROP;
}

function applyVisualStylesToDomImg(imgEl: HTMLImageElement, attrs: ImageAttrs) {
  const layoutMode: ImageLayoutMode = attrs.layoutMode ?? 'below';
  const crop = parseCropRect(attrs.cropRect);

  imgEl.setAttribute('data-layout-mode', layoutMode);
  imgEl.setAttribute('data-crop-rect', JSON.stringify(crop));

  if (attrs.width && attrs.width > 0) {
    imgEl.style.width = `${attrs.width}px`;
    imgEl.setAttribute('data-width', String(attrs.width));
  } else {
    imgEl.style.width = '';
    imgEl.removeAttribute('data-width');
  }

  if (attrs.height && attrs.height > 0) {
    imgEl.style.height = `${attrs.height}px`;
    imgEl.setAttribute('data-height', String(attrs.height));
  } else {
    imgEl.style.height = '';
    imgEl.removeAttribute('data-height');
  }

  if (layoutMode === 'inline') {
    imgEl.style.float = 'none';
    imgEl.style.display = 'inline-block';
    imgEl.style.verticalAlign = 'middle';
    imgEl.style.margin = '0 0.25rem';
  } else if (layoutMode === 'square-left') {
    imgEl.style.float = 'left';
    imgEl.style.display = 'block';
    imgEl.style.margin = '4px 16px 12px 0';
  } else if (layoutMode === 'square-right') {
    imgEl.style.float = 'right';
    imgEl.style.display = 'block';
    imgEl.style.margin = '4px 0 12px 16px';
  } else {
    imgEl.style.float = 'none';
    imgEl.style.display = 'block';
    imgEl.style.margin = '12px 0';
  }

  const top = Math.max(0, crop.y);
  const left = Math.max(0, crop.x);
  const right = Math.max(0, 100 - (left + crop.width));
  const bottom = Math.max(0, 100 - (top + crop.height));
  const isFullCrop = top === 0 && left === 0 && right === 0 && bottom === 0;

  imgEl.style.clipPath = isFullCrop
    ? ''
    : `inset(${top}% ${right}% ${bottom}% ${left}%)`;
  imgEl.style.maxWidth = '100%';
  imgEl.style.borderRadius = '10px';
}

export function TulistActiveImageBar({
  editor,
  paperRef,
  zoom = 100,
}: TulistActiveImageBarProps) {
  const [cropOpen, setCropOpen] = useState(false);
  const [selectedPos, setSelectedPos] = useState<number | null>(null);
  const [attrs, setAttrs] = useState<ImageAttrs>({});
  const [handleBox, setHandleBox] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);
  const [isDraggingMove, setIsDraggingMove] = useState(false);
  const [, setTick] = useState(0);

  const isBarActionRef = useRef(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const findDomImgForPos = useCallback(
    (pos: number | null): HTMLImageElement | null => {
      if (!editor || editor.isDestroyed || pos === null) return null;
      try {
        const domNode = editor.view.nodeDOM(pos);
        if (domNode instanceof HTMLImageElement) return domNode;
        if (domNode instanceof HTMLElement) {
          return domNode.querySelector('img');
        }
      } catch {
        // Abaikan jika pos tidak valid
      }
      const imgs = editor.view.dom.querySelectorAll('img');
      return imgs[0] ?? null;
    },
    [editor]
  );

  const syncHandleGeometry = useCallback(
    (pos: number | null) => {
      if (!editor || editor.isDestroyed || pos === null) {
        setHandleBox(null);
        return;
      }
      const imgEl = findDomImgForPos(pos);
      if (!imgEl) {
        setHandleBox(null);
        return;
      }

      const rect = imgEl.getBoundingClientRect();
      const containerRect =
        paperRef?.current?.getBoundingClientRect() ??
        document.body.getBoundingClientRect();
      const scale = zoom / 100 || 1;

      setHandleBox({
        left: (rect.left - containerRect.left) / scale,
        top: (rect.top - containerRect.top) / scale,
        width: rect.width / scale,
        height: rect.height / scale,
      });
    },
    [editor, findDomImgForPos, paperRef, zoom]
  );

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const syncFromEditor = () => {
      if (editor.isDestroyed) return;
      const { selection } = editor.state;

      if (selection instanceof NodeSelection && selection.node.type.name === 'image') {
        const nextAttrs = selection.node.attrs as ImageAttrs;
        setSelectedPos(selection.from);
        setAttrs(nextAttrs);
        const imgEl = findDomImgForPos(selection.from);
        if (imgEl) {
          applyVisualStylesToDomImg(imgEl, nextAttrs);
        }
        requestAnimationFrame(() => syncHandleGeometry(selection.from));
      } else if (!isBarActionRef.current) {
        setSelectedPos(null);
        setHandleBox(null);
        setCropOpen(false);
      }

      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === 'image') {
          const domImg = findDomImgForPos(pos);
          if (domImg) {
            applyVisualStylesToDomImg(domImg, node.attrs as ImageAttrs);
          }
        }
      });

      setTick((t) => t + 1);
    };

    syncFromEditor();
    editor.on('selectionUpdate', syncFromEditor);
    editor.on('update', syncFromEditor);
    window.addEventListener('resize', syncFromEditor);

    return () => {
      editor.off('selectionUpdate', syncFromEditor);
      editor.off('update', syncFromEditor);
      window.removeEventListener('resize', syncFromEditor);
    };
  }, [editor, findDomImgForPos, syncHandleGeometry]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
    };
  }, []);

  const commitImageAttrs = useCallback(
    (partial: Partial<ImageAttrs>) => {
      if (!editor || editor.isDestroyed || selectedPos === null) return;
      const node = editor.state.doc.nodeAt(selectedPos);
      if (!node || node.type.name !== 'image') return;

      const merged: ImageAttrs = {
        ...(node.attrs as ImageAttrs),
        ...partial,
      };

      const tr = editor.state.tr.setNodeMarkup(selectedPos, undefined, {
        ...node.attrs,
        ...merged,
      });
      editor.view.dispatch(tr);

      setAttrs(merged);
      const imgEl = findDomImgForPos(selectedPos);
      if (imgEl) {
        applyVisualStylesToDomImg(imgEl, merged);
      }
      requestAnimationFrame(() => syncHandleGeometry(selectedPos));
    },
    [editor, selectedPos, findDomImgForPos, syncHandleGeometry]
  );

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!editor || selectedPos === null) return;
    const imgEl = findDomImgForPos(selectedPos);
    if (!imgEl) return;

    const rect = imgEl.getBoundingClientRect();
    const scale = zoom / 100 || 1;
    const startWidth = attrs.width ?? Math.round(rect.width / scale);
    const startHeight = attrs.height ?? Math.round(rect.height / scale);
    const aspectRatio = startHeight > 0 ? startWidth / startHeight : 1;
    const startX = e.clientX;
    const startY = e.clientY;

    let latestW = startWidth;
    let latestH = startHeight;

    const onMove = (moveEvt: PointerEvent) => {
      const dx = (moveEvt.clientX - startX) / scale;
      const dy = (moveEvt.clientY - startY) / scale;

      latestW = Math.max(48, Math.min(1200, Math.round(startWidth + dx)));
      latestH = moveEvt.shiftKey
        ? Math.max(48, Math.min(1200, Math.round(latestW / aspectRatio)))
        : Math.max(48, Math.min(1200, Math.round(startHeight + dy)));

      imgEl.style.width = `${latestW}px`;
      imgEl.style.height = `${latestH}px`;
      syncHandleGeometry(selectedPos);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dragCleanupRef.current = null;
      commitImageAttrs({ width: latestW, height: latestH });
    };

    dragCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleMovePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (!editor || editor.isDestroyed || selectedPos === null) return;
    const sourceNode = editor.state.doc.nodeAt(selectedPos);
    if (!sourceNode || sourceNode.type.name !== 'image') return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Abaikan jika tidak didukung
    }

    isBarActionRef.current = true;
    setIsDraggingMove(true);

    const nodeJson = sourceNode.toJSON();
    let latestDropPos: number | null = null;

    const onMove = (moveEvt: PointerEvent) => {
      if (editor.isDestroyed) return;
      const hit = editor.view.posAtCoords({
        left: moveEvt.clientX,
        top: moveEvt.clientY,
      });
      if (hit && typeof hit.pos === 'number') {
        latestDropPos = Math.max(1, Math.min(editor.state.doc.content.size, hit.pos));
      }
      syncHandleGeometry(selectedPos);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      dragCleanupRef.current = null;
      setIsDraggingMove(false);

      if (!editor.isDestroyed && latestDropPos !== null) {
        const currentNode = editor.state.doc.nodeAt(selectedPos);
        if (currentNode && currentNode.type.name === 'image') {
          const from = selectedPos;
          const to = selectedPos + currentNode.nodeSize;

          if (latestDropPos < from || latestDropPos > to) {
            const targetPos =
              latestDropPos > to
                ? Math.max(1, latestDropPos - currentNode.nodeSize)
                : Math.max(1, latestDropPos);

            try {
              const tr = editor.state.tr;
              const createdNode = editor.schema.nodeFromJSON(nodeJson);
              tr.delete(from, to);
              const safePos = Math.max(0, Math.min(tr.doc.content.size, targetPos));
              tr.insert(safePos, createdNode);
              editor.view.dispatch(tr);
              setSelectedPos(safePos);
              requestAnimationFrame(() => syncHandleGeometry(safePos));
            } catch {
              editor
                .chain()
                .focus()
                .deleteRange({ from, to })
                .insertContentAt(Math.max(1, targetPos), nodeJson)
                .run();
            }
          }
        }
      }

      setTimeout(() => {
        isBarActionRef.current = false;
      }, 80);
    };

    dragCleanupRef.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (!editor || editor.isDestroyed || selectedPos === null) {
    return null;
  }

  const node = editor.state.doc.nodeAt(selectedPos);
  if (!node || node.type.name !== 'image') {
    return null;
  }

  const currentAttrs = (node.attrs ?? attrs) as ImageAttrs;
  const widthVal =
    typeof currentAttrs.width === 'number' && !Number.isNaN(currentAttrs.width)
      ? currentAttrs.width
      : '';
  const heightVal =
    typeof currentAttrs.height === 'number' && !Number.isNaN(currentAttrs.height)
      ? currentAttrs.height
      : '';
  const layoutMode: ImageLayoutMode = currentAttrs.layoutMode ?? 'below';
  const crop = parseCropRect(currentAttrs.cropRect);

  const handleLayoutSelect = (mode: ImageLayoutMode) => {
    commitImageAttrs({ layoutMode: mode });
    if (mode === 'below') {
      try {
        editor.chain().insertContent({ type: 'paragraph' }).focus('end').run();
      } catch {
        // Aman
      }
    }
  };

  const handleCropChange = (partial: Partial<ImageCropRect>) => {
    const next: ImageCropRect = { ...crop, ...partial };
    next.x = Number.isFinite(next.x) ? Math.max(0, Math.min(85, next.x)) : 0;
    next.y = Number.isFinite(next.y) ? Math.max(0, Math.min(85, next.y)) : 0;
    next.width = Number.isFinite(next.width)
      ? Math.max(15, Math.min(100 - next.x, next.width))
      : 100;
    next.height = Number.isFinite(next.height)
      ? Math.max(15, Math.min(100 - next.y, next.height))
      : 100;
    commitImageAttrs({ cropRect: next });
  };
const menuHeightEstimate = cropOpen ? 86 : 44;
  const barTopPx = handleBox
          ? Math.max(8, handleBox.top - menuHeightEstimate - 12)
          : 8;
        const barLeftPx = handleBox
          ? Math.max(28, handleBox.left + (layoutMode === 'inline' ? 18 : 0))
          : 8;
  //const barLeftPx = handleBox ? Math.max(8, handleBox.left) : 8;

  return (
    <>
      {handleBox && paperRef?.current && (
        <div
          onMouseDown={(e) => {
            e.stopPropagation();
            isBarActionRef.current = true;
          }}
          onMouseUp={() => {
            setTimeout(() => {
              isBarActionRef.current = false;
            }, 60);
          }}
          onClick={(e) => e.stopPropagation()}
          style={{
            left: `${barLeftPx}px`,
            top: `${barTopPx}px`,
          }}
          className="absolute z-40 flex flex-wrap items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/95 text-white text-[11px] shadow-xl border border-slate-700/80 backdrop-blur"
        >
          <span className="px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">
            Gambar Aktif
          </span>

          <label className="flex items-center gap-1 text-slate-300">
            <span>W</span>
            <input
              type="number"
              min={48}
              max={1200}
              placeholder="auto"
              value={widthVal}
              onChange={(e) =>
                commitImageAttrs({
                  width: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="w-14 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white"
            />
          </label>

          <label className="flex items-center gap-1 text-slate-300">
            <span>H</span>
            <input
              type="number"
              min={48}
              max={1200}
              placeholder="auto"
              value={heightVal}
              onChange={(e) =>
                commitImageAttrs({
                  height: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="w-14 px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white"
            />
          </label>

          <button
            type="button"
            title="Reset Ukuran & Crop"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() =>
              commitImageAttrs({
                width: null,
                height: null,
                cropRect: DEFAULT_CROP,
              })
            }
            className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <span className="h-4 w-px bg-slate-700" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleLayoutSelect('inline')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                layoutMode === 'inline'
                  ? 'bg-sky-500 text-white font-medium'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <AlignJustify className="w-3 h-3" />
              <span>Menyatu</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleLayoutSelect('square-left')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                layoutMode === 'square-left'
                  ? 'bg-sky-500 text-white font-medium'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <AlignLeft className="w-3 h-3" />
              <span>Square Kiri</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleLayoutSelect('square-right')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                layoutMode === 'square-right'
                  ? 'bg-sky-500 text-white font-medium'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <AlignRight className="w-3 h-3" />
              <span>Square Kanan</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleLayoutSelect('above')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                layoutMode === 'above'
                  ? 'bg-sky-500 text-white font-medium'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <ArrowUpFromLine className="w-3 h-3" />
              <span>Atas Paragraf</span>
            </button>

            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleLayoutSelect('below')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
                layoutMode === 'below'
                  ? 'bg-sky-500 text-white font-medium'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <ArrowDownFromLine className="w-3 h-3" />
              <span>Bawah Paragraf</span>
            </button>
          </div>

          <span className="h-4 w-px bg-slate-700" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setCropOpen((v) => !v)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded ${
              cropOpen
                ? 'bg-rose-500 text-white font-medium'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Crop className="w-3 h-3" />
            <span>Crop</span>
          </button>

          {cropOpen && (
            <div className="w-full pt-1.5 mt-1 border-t border-slate-800 flex flex-wrap items-center gap-2.5 text-[11px] text-slate-300">
              <label className="flex items-center gap-1">
                <span>X%</span>
                <input
                  type="number"
                  min={0}
                  max={85}
                  value={crop.x}
                  onChange={(e) => handleCropChange({ x: Number(e.target.value) })}
                  className="w-12 px-1 py-0.5 rounded bg-slate-800 border border-slate-600 text-white"
                />
              </label>
              <label className="flex items-center gap-1">
                <span>Y%</span>
                <input
                  type="number"
                  min={0}
                  max={85}
                  value={crop.y}
                  onChange={(e) => handleCropChange({ y: Number(e.target.value) })}
                  className="w-12 px-1 py-0.5 rounded bg-slate-800 border border-slate-600 text-white"
                />
              </label>
              <label className="flex items-center gap-1">
                <span>Lebar%</span>
                <input
                  type="number"
                  min={15}
                  max={100}
                  value={crop.width}
                  onChange={(e) => handleCropChange({ width: Number(e.target.value) })}
                  className="w-12 px-1 py-0.5 rounded bg-slate-800 border border-slate-600 text-white"
                />
              </label>
              <label className="flex items-center gap-1">
                <span>Tinggi%</span>
                <input
                  type="number"
                  min={15}
                  max={100}
                  value={crop.height}
                  onChange={(e) => handleCropChange({ height: Number(e.target.value) })}
                  className="w-12 px-1 py-0.5 rounded bg-slate-800 border border-slate-600 text-white"
                />
              </label>
            </div>
          )}
        </div>
      )}

      {handleBox && paperRef?.current && (
        <div
          style={{
            left: `${handleBox.left}px`,
            top: `${handleBox.top}px`,
            width: `${handleBox.width}px`,
            height: `${handleBox.height}px`,
          }}
          className={`pointer-events-none absolute z-30 rounded-xl ring-2 ${
            isDraggingMove ? 'ring-amber-400 bg-amber-400/10' : 'ring-sky-500'
          }`}
        >
          {layoutMode === 'inline' && (
            <button
              type="button"
              aria-label="Drag posisi gambar menyatu paragraf"
              title="Tarik hamburger untuk memindahkan gambar di paragraf"
              onMouseDown={(e) => e.preventDefault()}
              onPointerDown={handleMovePointerDown}
              className="pointer-events-auto absolute -top-3 -left-3 z-50 w-6 h-6 rounded-md bg-slate-900 text-white border-2 border-white shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing hover:bg-sky-600 transition"
            >
              <Menu className="w-3.5 h-3.5" />
            </button>
          )}

          <div
            role="separator"
            aria-label="Drag resize gambar"
            title="Tarik untuk resize (tahan Shift untuk kunci rasio)"
            onPointerDown={handleResizePointerDown}
            className="pointer-events-auto absolute -bottom-2 -right-2 w-5 h-5 rounded-full bg-sky-500 text-white border-2 border-white shadow flex items-center justify-center cursor-nwse-resize"
          >
            <MoveDiagonal2 className="w-2.5 h-2.5" />
          </div>
        </div>
      )}
    </>
  );
}