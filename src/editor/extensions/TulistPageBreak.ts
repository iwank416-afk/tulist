// src/editor/extensions/TulistPageBreak.ts
import { Node, mergeAttributes } from '@tiptap/core';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    pageBreak: {
      /** Menyisipkan pageBreak nyata diikuti 1 paragraf kosong di bawahnya */
      insertPageBreak: () => ReturnType;
    };
  }
}

export const TulistPageBreak = Node.create({
  name: 'pageBreak',
  group: 'block',
  atom: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-node-type="page-break"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, {
        'data-node-type': 'page-break',
        'data-page-break': 'true',
        class: 'tulist-doc-page-break',
        contenteditable: 'false',
      }),
      ['span', { class: 'tulist-doc-page-break__label' }, 'Halaman Baru'],
    ];
  },

  addCommands() {
    return {
      insertPageBreak:
        () =>
        ({ chain }) =>
          chain()
            .focus()
            .insertContent([
              { type: this.name },
              { type: 'paragraph' },
            ])
            .run(),
    };
  },
});