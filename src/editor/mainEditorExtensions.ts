// src/editor/mainEditorExtensions.ts
// =============================================================================
// MAIN EDITOR EXTENSIONS
// =============================================================================
// File ini adalah "single source of truth" untuk semua extension Tiptap yang
// dipakai di editor utama.
//
// CARA MENAMBAH FITUR BARU:
//   1. Import extension-nya di blok "IMPORTS" di bawah.
//   2. Daftarkan di array yang dikembalikan oleh buildMainEditorExtensions().
//   3. Jika butuh command custom (seperti setFontSize), tambahkan:
//      - deklarasi di `declare module '@tiptap/core'` (blok TYPE AUGMENTATION)
//      - implementasi di extension-nya (lihat pola FontFamilyExtension).
//   4. Jika butuh styling tambahan, biasanya cukup lewat renderHTML di
//      addGlobalAttributes() — TIDAK perlu sentuh CSS global.
//
// URUTAN PENTING:
//   - TextStyle HARUS didaftarkan sebelum extension yang memakai mark
//     'textStyle' (FontFamily, FontSize, Color). Jika tidak, mark tidak
//     dikenali dan command setMark akan gagal diam-diam.
//   - Jangan daftarkan dua extension yang mengklaim node/mark yang sama
//     (contoh: Image bawaan Tiptap vs TulistImage). Pilih salah satu.
// =============================================================================


// =============================================================================
// IMPORTS
// =============================================================================
// --- Core ---
import { Extension } from '@tiptap/core';

// --- StarterKit: sudah membawa banyak extension dasar (bold, italic,
//     heading, bulletList, orderedList, blockquote, codeBlock, history, dll).
//     Jika Anda butuh override salah satunya, matikan dulu lewat
//     StarterKit.configure({ ... }) lalu daftarkan extension manual. ---
import StarterKit from '@tiptap/starter-kit';

// --- Mark / inline formatting ---
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';

// --- List ---
import { TaskList, TaskItem } from '@tiptap/extension-list';

// --- Alignment ---
import TextAlign from '@tiptap/extension-text-align';

// --- Placeholder (teks abu-abu saat editor kosong) ---
import Placeholder from '@tiptap/extension-placeholder';

// --- Table ---
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';

// --- Image custom (lihat src/editor/tulistImageExtension.ts) ---
// CATATAN: TulistImage diasumsikan sudah meng-extend Image bawaan Tiptap.
// Kalau TIDAK, ganti import Image di bawah dan daftarkan Image biasa.
import { TulistImage } from './tulistImageExtension';


// =============================================================================
// TYPE AUGMENTATION
// =============================================================================
// Mendeklarasikan command custom agar TypeScript mengenali
// `editor.chain().setFontSize(...)`, `editor.chain().setFontFamily(...)`, dst.
//
// TAMBAH COMMAND BARU DI SINI jika membuat extension custom baru,
// misalnya: `letterSpacing`, `lineHeight`, dll.
// =============================================================================
declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    // --- Font family ---
    fontFamily: {
      /** Terapkan font-family ke selection. */
      setFontFamily: (fontFamily: string) => ReturnType;
      /** Hapus font-family dari selection. */
      unsetFontFamily: () => ReturnType;
    };

    // --- Font size ---
    fontSize: {
      /** Terapkan font-size ke selection (contoh: '14px', '1.2em'). */
      setFontSize: (size: string) => ReturnType;
      /** Hapus font-size dari selection. */
      unsetFontSize: () => ReturnType;
    };

    // --- TEMPLATE: tambahkan command custom baru di bawah ini ---
    // letterSpacing: {
    //   setLetterSpacing: (value: string) => ReturnType;
    //   unsetLetterSpacing: () => ReturnType;
    // };
  }
}


// =============================================================================
// CUSTOM EXTENSION: FONT FAMILY
// =============================================================================
// Menyimpan font-family sebagai atribut pada mark 'textStyle'.
// Kenapa lewat textStyle? Karena font-family adalah styling inline yang
// menempel pada potongan teks, bukan pada block.
//
// Output HTML: <span style="font-family: Arial">teks</span>
// =============================================================================
export const FontFamilyExtension = Extension.create({
  name: 'fontFamily',

  // `types` menentukan mark apa yang boleh menampung atribut ini.
  // Default: textStyle. Bisa ditambah (misal 'heading') jika perlu.
  addOptions() {
    return {
      types: ['textStyle'],
    };
  },

  // addGlobalAttributes = menambah atribut ke mark yang sudah ada
  // (TIDAK membuat mark baru). Ini cara paling ringan untuk styling.
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontFamily: {
            default: null,

            // Saat parsing HTML → ambil style.fontFamily, buang tanda kutip
            // (browser kadang menulis font-family: "Arial").
            parseHTML: (element) =>
              element.style.fontFamily?.replace(/['"]+/g, '') || null,

            // Saat render ke HTML → tulis balik sebagai style.
            // Kembalikan {} jika kosong supaya tidak ada style="".
            renderHTML: (attributes) => {
              if (!attributes.fontFamily) {
                return {};
              }
              return {
                style: `font-family: ${attributes.fontFamily}`,
              };
            },
          },
        },
      },
    ];
  },

  // addCommands = command yang bisa dipanggil dari toolbar:
  //   editor.chain().setFontFamily('Arial').run()
  //   editor.chain().unsetFontFamily().run()
  addCommands() {
    return {
      setFontFamily:
        (fontFamily: string) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontFamily }).run(),

      unsetFontFamily:
        () =>
        ({ chain }) =>
          chain()
            .setMark('textStyle', { fontFamily: null })
            // removeEmptyTextStyle menghapus <span> yang jadi kosong
            // setelah atribut di-null-kan (mencegah <span></span> nyangkut).
            .removeEmptyTextStyle()
            .run(),
    };
  },
});


// =============================================================================
// CUSTOM EXTENSION: FONT SIZE
// =============================================================================
// Pola identik dengan FontFamilyExtension, hanya beda atribut & command.
// =============================================================================
export const FontSizeExtension = Extension.create({
  name: 'fontSize',

  addOptions() {
    return {
      types: ['textStyle'],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          fontSize: {
            default: null,

            parseHTML: (element) =>
              element.style.fontSize?.replace(/['"]+/g, '') || null,

            renderHTML: (attributes) => {
              if (!attributes.fontSize) {
                return {};
              }
              return {
                style: `font-size: ${attributes.fontSize}`,
              };
            },
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      setFontSize:
        (fontSize: string) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize }).run(),

      unsetFontSize:
        () =>
        ({ chain }) =>
          chain()
            .setMark('textStyle', { fontSize: null })
            .removeEmptyTextStyle()
            .run(),
    };
  },
});


// =============================================================================
// BUILDER
// =============================================================================
// Fungsi ini dipanggil dari komponen editor (contoh: useEditor({ extensions:
// buildMainEditorExtensions() })). Parameter `placeholder` bisa dikustom
// per-editor (misal editor catatan vs editor komentar).
//
// SUSUNAN ARRAY & ALASAN URUTAN:
//   1. StarterKit         → fondasi (wajib paling awal)
//   2. Underline          → mark inline sederhana
//   3. TextStyle          → WAJIB sebelum FontFamily/FontSize/Color
//   4. FontFamily/FontSize→ custom extension berbasis textStyle
//   5. Highlight          → mark inline dengan warna background
//   6. Link               → mark inline
//   7. TaskList/TaskItem  → block list
//   8. TulistImage        → node image (menggantikan Image bawaan)
//   9. TextAlign          → atribut pada heading & paragraph
//  10. Color              → mark inline (butuh textStyle)
//  11. Sub/Superscript    → mark inline
//  12. Placeholder        → dekorasi teks kosong
//  13. Table*             → block table + turunannya
//
// JIKA INGIN MENONAKTIFKAN FITUR STARTERKIT:
//   StarterKit.configure({
//     heading: false,        // matikan heading bawaan
//     codeBlock: false,      // matikan codeBlock
//     // ...lihat daftar opsi di docs StarterKit
//   })
// =============================================================================
export function buildMainEditorExtensions(
  placeholder = 'Ketik naskah utama di sini...'
) {
  return [
    // --- Fondasi ---
    StarterKit,

    // --- Mark inline dasar ---
    Underline,

    // --- Basis untuk semua styling textStyle ---
    // PENTING: cukup didaftarkan SEKALI. Jangan duplikat.
    TextStyle,

    // --- Custom: font family & font size ---
    FontFamilyExtension,
    FontSizeExtension,

    // --- Highlight (multicolor = boleh lebih dari satu warna) ---
    Highlight.configure({ multicolor: true }),

    // --- Link ---
    // openOnClick: false → klik link tidak langsung buka browser saat edit.
    // Aktifkan lewat Ctrl+Klik atau handler terpisah jika perlu.
    Link.configure({ openOnClick: false }),

    // --- Task list (checkbox) ---
    // nested: true → task item boleh berisi sub-list.
    TaskList,
    TaskItem.configure({ nested: true }),

    // --- Image ---
    // CATATAN: Hanya daftarkan SATU extension image.
    // TulistImage diasumsikan sudah meng-extend Image, sehingga cukup ini saja.
    // Jika TulistImage ternyata TIDAK extend Image, ganti baris ini dengan:
    //   Image.configure({ inline: false, allowBase64: true }),
    TulistImage.configure({
      inline: true,
      allowBase64: true,
    }),

    // --- Text alignment ---
    // Hanya diterapkan pada heading & paragraph (bukan semua block).
    // Tambahkan 'image', 'table', dll di array `types` jika perlu.
    TextAlign.configure({
      types: ['heading', 'paragraph'],
    }),

    // --- Warna teks (butuh TextStyle) ---
    Color,

    // --- Subscript & Superscript ---
    Subscript,
    Superscript,

    // --- Placeholder ---
    Placeholder.configure({
      placeholder,
    }),

    // --- Table ---
    // resizable: true → user bisa drag lebar kolom.
    Table.configure({ resizable: true }),
    TableRow,
    TableHeader,
    TableCell,

    // ---------------------------------------------------------------------
    // TAMBAH EXTENSION BARU DI BAWAH INI
    // ---------------------------------------------------------------------
    // Contoh extension yang sering ditambahkan nanti:
    //
    // import CharacterCount from '@tiptap/extension-character-count';
    // CharacterCount.configure({ limit: 10000 }),
    //
    // import Typography from '@tiptap/extension-typography';
    // Typography,   // auto-replace "--" → "—", "->" → "→", dll.
    //
    // import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
    // CodeBlockLowlight.configure({ lowlight }),
    //
    // import HorizontalRule from '@tiptap/extension-horizontal-rule';
    // HorizontalRule,
    //
    // import Youtube from '@tiptap/extension-youtube';
    // Youtube.configure({ controls: false }),
    //
    // import { LineHeight } from './lineHeightExtension'; // custom
    // LineHeight,
    // ---------------------------------------------------------------------
  ];
}