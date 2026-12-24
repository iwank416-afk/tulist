// src/editor/extensions/TulistOrderedList.ts
import { mergeAttributes } from '@tiptap/core';
import OrderedList from '@tiptap/extension-ordered-list';

export type NumberFormatType =
  | 'decimal'      // 1.
  | 'lower-alpha'  // a.
  | 'upper-alpha'  // A.
  | 'lower-paren'  // a)
  | 'upper-paren'; // A)

export type NumberingModeType = 'reset' | 'continue' | 'custom';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    tulistOrderedList: {
      setNumberFormat: (format: NumberFormatType) => ReturnType;
      continueNumbering: () => ReturnType;
      setCustomStart: (start: number) => ReturnType;
      resetNumbering: () => ReturnType;
    };
  }
}

export const TulistOrderedList = OrderedList.extend({
  name: 'orderedList',

  addAttributes() {
    return {
      ...this.parent?.(),
      numberFormat: {
        default: 'decimal' as NumberFormatType,
        parseHTML: (el) =>
          (el.getAttribute('data-number-format') as NumberFormatType) || 'decimal',
        renderHTML: (attrs) => ({
          'data-number-format': attrs.numberFormat || 'decimal',
        }),
      },
      start: {
        default: 1,
        parseHTML: (el) => {
          const parsed = Number(el.getAttribute('start') || el.getAttribute('data-start'));
          return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
        },
        renderHTML: (attrs) => {
          const startVal = Number.isFinite(Number(attrs.start)) && Number(attrs.start) > 0
            ? Math.floor(Number(attrs.start))
            : 1;
          return {
            start: startVal,
            'data-start': String(startVal),
          };
        },
      },
      numberingMode: {
        default: 'reset' as NumberingModeType,
        parseHTML: (el) =>
          (el.getAttribute('data-numbering-mode') as NumberingModeType) || 'reset',
        renderHTML: (attrs) => ({
          'data-numbering-mode': attrs.numberingMode || 'reset',
        }),
      },
    };
  },

  renderHTML({ HTMLAttributes }) {
    const startVal = Number(HTMLAttributes['data-start'] ?? HTMLAttributes.start ?? 1);
    const fmt = HTMLAttributes['data-number-format'] as NumberFormatType | undefined;
    const usesCounter = fmt === 'lower-paren' || fmt === 'upper-paren';

    const styleParts: string[] = [];
    if (HTMLAttributes.style) {
      styleParts.push(String(HTMLAttributes.style));
    }
    if (usesCounter) {
      styleParts.push(`--tulist-start: ${startVal}`);
    }

    return [
      'ol',
      mergeAttributes(this.options.HTMLAttributes, HTMLAttributes, {
        ...(styleParts.length > 0 ? { style: styleParts.join('; ') } : {}),
      }),
      0,
    ];
  },

  addCommands() {
    return {
      ...this.parent?.(),

      setNumberFormat:
        (format: NumberFormatType) =>
        ({ state, chain }) => {
          const isInOrdered = state.selection.$from.node(-1)?.type.name === 'orderedList'
            || Array.from({ length: state.selection.$from.depth }, (_, i) =>
                state.selection.$from.node(i + 1).type.name
              ).includes('orderedList');

          if (!isInOrdered) {
            return chain()
              .toggleOrderedList()
              .updateAttributes('orderedList', { numberFormat: format })
              .run();
          }

          return chain().updateAttributes('orderedList', { numberFormat: format }).run();
        },

      continueNumbering:
        () =>
        ({ state, tr, dispatch }) => {
          const { $from } = state.selection;
          let currentListPos = -1;
          let currentListDepth = -1;

          for (let d = $from.depth; d > 0; d--) {
            if ($from.node(d).type.name === 'orderedList') {
              currentListDepth = d;
              currentListPos = $from.before(d);
              break;
            }
          }

          if (currentListDepth === -1 || currentListPos === -1) return false;

          let nextStart = 1;
          let prevFormat: NumberFormatType | null = null;

          state.doc.nodesBetween(0, currentListPos, (node, pos) => {
            if (node.type.name === 'orderedList' && pos < currentListPos) {
              const prevStart = Number(node.attrs.start) || 1;
              const itemCount = node.childCount || 0;
              nextStart = prevStart + itemCount;
              prevFormat = (node.attrs.numberFormat as NumberFormatType) || null;
            }
          });

          if (dispatch) {
            const currentNode = state.doc.nodeAt(currentListPos);
            if (!currentNode) return false;

            tr.setNodeMarkup(currentListPos, undefined, {
              ...currentNode.attrs,
              start: nextStart,
              numberingMode: 'continue' as NumberingModeType,
              ...(prevFormat ? { numberFormat: prevFormat } : {}),
            });
            dispatch(tr);
          }

          return true;
        },

      setCustomStart:
        (start: number) =>
        ({ chain }) => {
          const safeStart = Number.isFinite(start) && start > 0 ? Math.floor(start) : 1;
          return chain()
            .updateAttributes('orderedList', {
              start: safeStart,
              numberingMode: 'custom' as NumberingModeType,
            })
            .run();
        },

      resetNumbering:
        () =>
        ({ chain }) => {
          return chain()
            .updateAttributes('orderedList', {
              start: 1,
              numberingMode: 'reset' as NumberingModeType,
            })
            .run();
        },
    };
  },
});