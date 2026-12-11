// src/flexbox/flexboxTypes.ts
import type { FlexcardAlign } from '../../components/tulist/TulistBlockDndWrapper';

export type { FlexcardAlign };

export interface FlexSectionItem {
  id: string;
  label?: string;
  html: string;
  plainText?: string;
  align?: FlexcardAlign;
}