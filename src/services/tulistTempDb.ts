// src/services/tulistTempDb.ts
import type { JSONContent } from '@tiptap/react';

const TEMP_DB_KEY = 'tulist_temp_db_v1';

export interface TulistHeadingItem {
  id: string;
  level: number;
  text: string;
}

export interface TulistTempSession {
  version: 1;
  title: string;
  filePath: string | null;
  workspaceMode: 'document' | 'flexbox';
  manualPages: number;
  doc: JSONContent | null;
  sections: unknown[];
  headings: TulistHeadingItem[];
  updatedAt: string;
}

export function extractHeadingsFromDoc(doc: JSONContent | null): TulistHeadingItem[] {
  if (!doc || !Array.isArray(doc.content)) return [];
  const headings: TulistHeadingItem[] = [];

  doc.content.forEach((node, idx) => {
    if (node.type === 'heading') {
      const level = Number(node.attrs?.level ?? 2);
      const text = (node.content ?? [])
        .map((c) => c.text ?? '')
        .join('')
        .trim();
      if (text) {
        headings.push({ id: `h-${idx}-${level}`, level, text });
      }
    }
  });

  return headings;
}

export function saveTempSession(partial: Partial<TulistTempSession>): TulistTempSession | null {
  try {
    const prev = loadTempSession();
    const next: TulistTempSession = {
      version: 1,
      title: partial.title ?? prev?.title ?? 'Dokumen Baru',
      filePath: partial.filePath !== undefined ? partial.filePath : prev?.filePath ?? null,
      workspaceMode: partial.workspaceMode ?? prev?.workspaceMode ?? 'document',
      manualPages: partial.manualPages ?? prev?.manualPages ?? 1,
      doc: partial.doc !== undefined ? partial.doc : prev?.doc ?? null,
      sections: partial.sections ?? prev?.sections ?? [],
      headings:
        partial.doc !== undefined
          ? extractHeadingsFromDoc(partial.doc)
          : partial.headings ?? prev?.headings ?? [],
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(TEMP_DB_KEY, JSON.stringify(next));
    return next;
  } catch (err) {
    console.warn('Gagal menyimpan Temp DB tulist:', err);
    return null;
  }
}

export function loadTempSession(): TulistTempSession | null {
  try {
    const raw = localStorage.getItem(TEMP_DB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TulistTempSession;
    if (!parsed || parsed.version !== 1) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearTempSession(): void {
  try {
    localStorage.removeItem(TEMP_DB_KEY);
  } catch {
    // ignore storage errors
  }
}