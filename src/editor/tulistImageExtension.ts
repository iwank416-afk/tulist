// src/editor/tulistImageExtension.ts
import Image from '@tiptap/extension-image';
import { NodeSelection } from '@tiptap/pm/state';

export type ImageLayoutMode = 'inline' | 'above' | 'below';

export interface ImageCropRect {
  x: number; // % (0 - 100)
  y: number; // % (0 - 100)
  width: number; // % (10 - 100)
  height: number; // % (10 - 100)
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
        parseHTML: (el) => {
          const raw = el.getAttribute('data-crop-rect');
          if (!raw) return DEFAULT_CROP;
          try {
            return { ...DEFAULT_CROP, ...JSON.parse(raw) };
          } catch {
            return DEFAULT_CROP;
          }
        },
        renderHTML: (attrs) => ({
          'data-crop-rect': JSON.stringify(attrs.cropRect || DEFAULT_CROP),
        }),
      },
    };
  },

  addCommands() {
    return {
      setTulistImage:
        (attrs) =>
        ({ commands }) => {
          const layoutMode: ImageLayoutMode = attrs.layoutMode ?? 'below';
          const imageNode = {
            type: this.name,
            attrs: {
              src: attrs.src,
              alt: attrs.alt ?? 'Gambar',
              title: attrs.title ?? attrs.alt ?? 'Gambar',
              width: attrs.width ?? null,
              height: attrs.height ?? null,
              layoutMode,
              cropRect: attrs.cropRect ?? DEFAULT_CROP,
            },
          };

          if (layoutMode === 'inline') {
            return commands.insertContent(imageNode);
          }

          if (layoutMode === 'above') {
            return commands.insertContent([imageNode, { type: 'paragraph' }]);
          }

          // 'below' (default): paragraf baru di bawah gambar agar kursor langsung siap mengetik
          return commands.insertContent([imageNode, { type: 'paragraph' }]);
        },

      updateSelectedImageAttrs:
        (attrs) =>
  ({ state, tr, dispatch }) => {
    const { selection } = state;
    let targetPos: number | null = null;
    let currentAttrs: Record<string, unknown> | null = null;

    if (selection instanceof NodeSelection && selection.node.type.name === this.name) {
      targetPos = selection.from;
      currentAttrs = selection.node.attrs as Record<string, unknown>;
    } else {
      state.doc.nodesBetween(
        Math.max(0, selection.from - 1),
        Math.min(state.doc.content.size, selection.to + 1),
        (node, pos) => {
          if (node.type.name === this.name && targetPos === null) {
            targetPos = pos;
            currentAttrs = node.attrs as Record<string, unknown>;
          }
        }
      );
    }

    if (targetPos === null || !currentAttrs) return false;

    if (dispatch) {
      tr.setNodeMarkup(targetPos, undefined, {
        ...currentAttrs,
        ...attrs,
      });
      dispatch(tr);
    }
    return true;
        },
    };
  },
});