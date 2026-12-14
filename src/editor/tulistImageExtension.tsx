// src/editor/tulistImageExtension.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from '@tiptap/extension-image';
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';

export type ImageLayoutMode = 'inline' | 'above' | 'below';

export interface ImageCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    tulistImage: {
      setTulistImage: (attrs: {
        src: string;
        alt?: string;
        title?: string;
        width?: number | null;
        height?: number | null;
        layoutMode?: ImageLayoutMode;
        cropRect?: ImageCropRect;
      }) => ReturnType;
      updateSelectedImageAttrs: (attrs: {
        width?: number | null;
        height?: number | null;
        layoutMode?: ImageLayoutMode;
        cropRect?: ImageCropRect;
      }) => ReturnType;
    };
  }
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

function TulistImageNodeView({ node, selected, updateAttributes }: NodeViewProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [dragSize, setDragSize] = useState<{ width: number; height: number } | null>(null);

  const attrs = node.attrs as {
    src: string;
    alt?: string;
    title?: string;
    width?: number | null;
    height?: number | null;
    layoutMode?: ImageLayoutMode;
    cropRect?: unknown;
  };

  const layoutMode: ImageLayoutMode = attrs.layoutMode ?? 'below';
  const crop = parseCropRect(attrs.cropRect);

  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      const imgEl = imgRef.current;
      if (!imgEl) return;

      const rect = imgEl.getBoundingClientRect();
      const startWidth = attrs.width ?? Math.round(rect.width);
      const startHeight = attrs.height ?? Math.round(rect.height);
      const aspectRatio = startHeight > 0 ? startWidth / startHeight : 1;
      const startX = e.clientX;
      const startY = e.clientY;

      let latestWidth = startWidth;
      let latestHeight = startHeight;

      const onPointerMove = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const deltaY = moveEvent.clientY - startY;

        const nextWidth = Math.max(48, Math.min(1200, Math.round(startWidth + deltaX)));
        const nextHeight = moveEvent.shiftKey
          ? Math.max(48, Math.min(1200, Math.round(nextWidth / aspectRatio)))
          : Math.max(48, Math.min(1200, Math.round(startHeight + deltaY)));

        latestWidth = nextWidth;
        latestHeight = nextHeight;
        setDragSize({ width: nextWidth, height: nextHeight });
      };

      const onPointerUp = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        setDragSize(null);
        updateAttributes({
          width: latestWidth,
          height: latestHeight,
        });
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
    },
    [attrs.width, attrs.height, updateAttributes]
  );

  useEffect(() => {
    return () => {
      setDragSize(null);
    };
  }, []);

  const displayWidth = dragSize?.width ?? attrs.width ?? undefined;
  const displayHeight = dragSize?.height ?? attrs.height ?? undefined;

  const topInset = Math.max(0, crop.y);
  const leftInset = Math.max(0, crop.x);
  const rightInset = Math.max(0, 100 - (leftInset + crop.width));
  const bottomInset = Math.max(0, 100 - (topInset + crop.height));
  const hasCrop =
    topInset > 0 || leftInset > 0 || rightInset > 0 || bottomInset > 0;

  const wrapperClass =
    layoutMode === 'inline'
      ? 'relative inline-block align-middle mx-1 select-none'
      : 'relative block my-3 select-none';

  return (
    <NodeViewWrapper
      as={layoutMode === 'inline' ? 'span' : 'div'}
      className={wrapperClass}
      data-layout-mode={layoutMode}
    >
      <div
        className={`relative inline-block rounded-xl transition-shadow ${
          selected ? 'ring-2 ring-sky-500 shadow-md' : ''
        }`}
      >
        <img
          ref={imgRef}
          src={attrs.src}
          alt={attrs.alt ?? 'Gambar'}
          title={attrs.title ?? attrs.alt ?? 'Gambar'}
          draggable={false}
          style={{
            width: displayWidth ? `${displayWidth}px` : undefined,
            height: displayHeight ? `${displayHeight}px` : undefined,
            clipPath: hasCrop
              ? `inset(${topInset}% ${rightInset}% ${bottomInset}% ${leftInset}%)`
              : undefined,
          }}
          className="block max-w-full rounded-xl select-none"
        />

        {dragSize && (
          <div className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded bg-slate-900/90 text-white text-[11px] font-mono shadow">
            {dragSize.width} × {dragSize.height} px
          </div>
        )}

        {selected && (
          <div
            role="separator"
            aria-label="Tarik untuk mengubah ukuran gambar"
            title="Tarik untuk resize (tahan Shift untuk kunci rasio)"
            onPointerDown={handleResizePointerDown}
            className="absolute -bottom-1.5 -right-1.5 w-4 h-4 rounded-full bg-sky-500 border-2 border-white shadow cursor-nwse-resize hover:scale-110 transition-transform"
          />
        )}
      </div>
    </NodeViewWrapper>
  );
}

export const TulistImage = Image.extend({
  name: 'image',

  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el) => {
          const raw = el.getAttribute('data-width') ?? el.getAttribute('width');
          return raw ? Number(raw) || null : null;
        },
        renderHTML: (attrs) =>
          attrs.width ? { 'data-width': String(attrs.width) } : {},
      },
      height: {
        default: null,
        parseHTML: (el) => {
          const raw = el.getAttribute('data-height') ?? el.getAttribute('height');
          return raw ? Number(raw) || null : null;
        },
        renderHTML: (attrs) =>
          attrs.height ? { 'data-height': String(attrs.height) } : {},
      },
      layoutMode: {
        default: 'below' as ImageLayoutMode,
        parseHTML: (el) =>
          (el.getAttribute('data-layout-mode') as ImageLayoutMode) || 'below',
        renderHTML: (attrs) => ({
          'data-layout-mode': attrs.layoutMode || 'below',
        }),
      },
      cropRect: {
        default: DEFAULT_CROP,
        parseHTML: (el) => parseCropRect(el.getAttribute('data-crop-rect')),
        renderHTML: (attrs) => ({
          'data-crop-rect': JSON.stringify(parseCropRect(attrs.cropRect)),
        }),
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(TulistImageNodeView);
  },
});