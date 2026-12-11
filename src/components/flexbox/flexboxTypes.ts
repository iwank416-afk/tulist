// src/components/flexbox/flexboxTypes.ts
import type { FlexcardAlign } from '../tulist/TulistBlockDndWrapper';

export type { FlexcardAlign };

// Tipe item yang dipakai FlexcardEditorItem.
// Sengaja dibuat kompatibel dengan DocSectionItem dari TulistBlockDndWrapper
// supaya bisa dipakai bolak-balik tanpa cast.
export interface FlexSectionItem {
  id: string;
  label?: string;
  html: string;
  plainText?: string;
  align?: FlexcardAlign;
}