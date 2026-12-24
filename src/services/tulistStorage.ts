// src/services/tulistStorage.ts
import type { JSONContent } from '@tiptap/react';

export interface TulistDocumentPayload {
  version: 1;
  title: string;
  updatedAt: string;
  doc: JSONContent;
}

export interface TempDocSessionRecord {
  sessionId: string;
  filePath: string | null;
  title: string;
  isDirty: boolean;
  lastSavedAt: string | null;
  tempConfig: Record<string, unknown>;
}

const TEMP_SESSION_KEY = 'tulist:temp_doc_session:v1';

export function readTempSession(): TempDocSessionRecord | null {
  try {
    const raw = sessionStorage.getItem(TEMP_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as TempDocSessionRecord;
  } catch {
    return null;
  }
}

export function writeTempSession(record: TempDocSessionRecord): void {
  try {
    sessionStorage.setItem(TEMP_SESSION_KEY, JSON.stringify(record));
  } catch {
    // Abaikan jika storage penuh atau diblokir
  }
}

export function clearTempSession(): void {
  try {
    sessionStorage.removeItem(TEMP_SESSION_KEY);
  } catch {
    // Abaikan
  }
}

export function buildTulistPayload(title: string, doc: JSONContent): TulistDocumentPayload {
  return {
    version: 1,
    title: title.trim() || 'Dokumen Baru',
    updatedAt: new Date().toISOString(),
    doc,
  };
}