// src/editor/mainEditorExtensions.ts
import { CommandProps, Extension } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';
import { TaskList } from '@tiptap/extension-list';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import BulletList from '@tiptap/extension-bullet-list';
import { TulistImage } from './tulistImageExtension';
import { TulistOrderedList } from './extensions/TulistOrderedList';
import { TulistTaskItem } from './extensions/TulistTaskItem';

//StarterKit.configure({ orderedList: false })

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
      setBulletColor: (color: string | null) => ReturnType;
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
//--


//--


//--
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
      bulletColor: {
        default: null as string | null,
        parseHTML: (element) => {
          const attrColor = element.getAttribute('data-bullet-color');
          if (attrColor) return attrColor;
          const styleProp = (element as HTMLElement).style?.getPropertyValue('--tulist-bullet-color');
          return styleProp ? styleProp.trim() : null;
        },
        renderHTML: (attributes) => {
          const color = (attributes.bulletColor as string | null) || null;
          if (!color) return {};
          return {
            'data-bullet-color': color,
            style: `--tulist-bullet-color: ${color};`,
          };
        },
      },
    };
  },

  addCommands() {
    return {
      ...this.parent?.(),
      setBulletStyle:
        (bulletStyle: BulletStyleType) =>
        ({ editor, commands }: CommandProps) => {
          if (!editor || editor.isDestroyed) return false;

          if (editor.isActive('taskList')) {
            commands.toggleTaskList();
          }

          if (!editor.isActive('bulletList')) {
            const toggled = commands.toggleBulletList();
            if (!toggled) return false;
          }

          if (editor.isActive('bulletList')) {
            return commands.updateAttributes('bulletList', { bulletStyle });
          }

          return true;
        },

      setBulletColor:
        (bulletColor: string | null) =>
        ({ editor, commands }: CommandProps) => {
          if (!editor || editor.isDestroyed) return false;

          if (editor.isActive('taskList')) {
            commands.toggleTaskList();
          }

          if (!editor.isActive('bulletList')) {
            const toggled = commands.toggleBulletList();
            if (!toggled) return false;
          }

          if (editor.isActive('bulletList')) {
            return commands.updateAttributes('bulletList', { bulletColor });
          }

          return true;
        },
    };
  },
});

export function buildMainEditorExtensions(
  placeholder = 'Ketik naskah utama di sini...'
) {
  return [
  // MATIKAN BULLET LIST & ORDERED LIST BAWAAN STARTERKIT
  StarterKit.configure({
    bulletList: false,
    orderedList: false,
    // StarterKit v3 sudah menyertakan underline & link
  }),

  TaskList,
  TulistTaskItem.configure({
    nested: true,
  }),

  TextStyle,
  FontFamilyExtension,
  FontSizeExtension,
  Highlight.configure({ multicolor: true }),

  // Custom BulletList & Custom OrderedList
  TulistBulletList,
  TulistOrderedList,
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