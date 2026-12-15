// src/editor/mainEditorExtensions.ts
import { Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import { TaskList, TaskItem } from '@tiptap/extension-list';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import BulletList from '@tiptap/extension-bullet-list';
import { TulistImage } from './tulistImageExtension';

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    fontFamily: {
      setFontFamily: (fontFamily: string) => ReturnType;
      unsetFontFamily: () => ReturnType;
    };
    fontSize: {
      setFontSize: (size: string) => ReturnType;
      unsetFontSize: () => ReturnType;
    };
    bulletStyle: {
      setBulletStyle: (style: BulletStyleType) => ReturnType;
    };
  }
}

export const FontFamilyExtension = Extension.create({
  name: 'fontFamily',
  addOptions() { return { types: ['textStyle'] }; },
  addGlobalAttributes() {
    return [{
      types: this.options.types,
      attributes: {
        fontFamily: {
          default: null,
          parseHTML: (element) => element.style.fontFamily?.replace(/['"]+/g, '') || null,
          renderHTML: (attributes) => attributes.fontFamily ? { style: `font-family: ${attributes.fontFamily}` } : {},
        },
      },
    }];
  },
  addCommands() {
    return {
      setFontFamily: (fontFamily: string) => ({ chain }) => chain().setMark('textStyle', { fontFamily }).run(),
      unsetFontFamily: () => ({ chain }) => chain().setMark('textStyle', { fontFamily: null }).removeEmptyTextStyle().run(),
    };
  },
});

export const FontSizeExtension = Extension.create({
  name: 'fontSize',
  addOptions() { return { types: ['textStyle'] }; },
  addGlobalAttributes() {
    return [{
      types: this.options.types,
      attributes: {
        fontSize: {
          default: null,
          parseHTML: (element) => element.style.fontSize?.replace(/['"]+/g, '') || null,
          renderHTML: (attributes) => attributes.fontSize ? { style: `font-size: ${attributes.fontSize}` } : {},
        },
      },
    }];
  },
  addCommands() {
    return {
      setFontSize: (fontSize: string) => ({ chain }) => chain().setMark('textStyle', { fontSize }).run(),
      unsetFontSize: () => ({ chain }) => chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    };
  },
});

export type BulletStyleType = 'disc' | 'circle' | 'square';

export const TulistBulletList = BulletList.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      bulletStyle: {
        default: 'disc' as BulletStyleType,
        parseHTML: (element) => {
          const val = element.getAttribute('data-bullet-style');
          return val === 'circle' || val === 'square' || val === 'disc' ? val : 'disc';
        },
        renderHTML: (attributes) => ({
          'data-bullet-style': (attributes.bulletStyle as BulletStyleType) || 'disc',
        }),
      },
    };
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setBulletStyle:
        (bulletStyle: BulletStyleType) =>
        ({ chain }) => {
          return chain()
            .focus()
            .command(({ tr, state, dispatch }) => {
              // Jika belum bulletList, jadikan bulletList
              if (!state.selection.$from.parent.type.name.includes('bulletList') && 
                  !state.selection.$from.node(-1)?.type.name.includes('bulletList')) {
                 // Cukup pakai toggleBulletList untuk mengubah dari paragraph
                 // namun kita lakukan manual di sini agar bisa langsung set attr
              }
              
              const { from, to } = state.selection;
              let updated = false;

              state.doc.nodesBetween(from, to, (node, pos) => {
                if (node.type.name === 'bulletList') {
                  tr.setNodeMarkup(pos, undefined, {
                    ...node.attrs,
                    bulletStyle: bulletStyle,
                  });
                  updated = true;
                }
              });

              if (!updated) {
                // Jika belum ada bullet list, buat dulu, lalu set style
                // Tiptap akan mendeteksi bahwa ini butuh wrapping
                return false; 
              }
              if (dispatch) dispatch(tr);
              return true;
            })
            .toggleBulletList() // Fallback jika blok masih paragraph
            .run();
        },
    };
  },
});

export function buildMainEditorExtensions(
  placeholder = 'Ketik naskah utama di sini...'
) {
  return [
    // MATIKAN BULLET LIST BAWAAN STARTERKIT
    StarterKit.configure({
      bulletList: false,
      // HAPUS DARI SINI, karena StarterKit v3 sudah bawa underline & link
      // underline: false, 
      // link: false,
    }),

    // JANGAN IMPORT/DAFTARKAN ULANG Underline dan Link di sini!
    // Underline, (HAPUS BARIS INI)
    // Link.configure({ openOnClick: false }), (HAPUS BARIS INI)

    TextStyle,
    FontFamilyExtension,
    FontSizeExtension,
    Highlight.configure({ multicolor: true }),
    
    TaskList,
    TaskItem.configure({ nested: true }),

    // Custom BulletList
    TulistBulletList,

    TulistImage.configure({ inline: true, allowBase64: true }),

    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Color,
    Subscript,
    Superscript,
    Placeholder.configure({ placeholder }),

    Table.configure({ resizable: true }),
    TableRow,
    TableHeader,
    TableCell,
  ];
}