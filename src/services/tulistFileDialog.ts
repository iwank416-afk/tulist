// src/services/tulistFileDialog.ts
import type { JSONContent } from '@tiptap/react';
import { buildTulistPayload, type TulistDocumentPayload } from './tulistStorage';

export interface SaveTulistResult {
  saved: boolean;
  filePath: string | null;
  title: string;
  payload?: TulistDocumentPayload;
}
export interface OpenTulistResult {
  opened: boolean;
  filePath: string | null;
  title: string;
  doc: JSONContent | null;
}

function ensureTulistExtension(filePath: string): string {
  return filePath.toLowerCase().endsWith('.tulist') ? filePath : `${filePath}.tulist`;
}

function deriveTitleFromPath(filePath: string, fallbackTitle = 'Dokumen Baru'): string {
  const normalized = filePath.replace(/\\/g, '/');
  const fileName = normalized.split('/').pop() || '';
  const withoutExt = fileName.replace(/\.tulist$/i, '').trim();
  return withoutExt || fallbackTitle;
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function saveTulistAs(
  title: string,
  doc: JSONContent,
  suggestedPath?: string | null
): Promise<SaveTulistResult> {
  const payload = buildTulistPayload(title, doc);
  const serialized = JSON.stringify(payload, null, 2);

  if (isTauriRuntime()) {
    const [{ save }, { writeTextFile }] = await Promise.all([
      import('@tauri-apps/plugin-dialog'),
      import('@tauri-apps/plugin-fs'),
    ]);

    const defaultName = `${(title.trim() || 'Dokumen Baru').replace(/[\\/:*?"<>|]/g, '_')}.tulist`;
    const selectedPath = await save({
      defaultPath: suggestedPath || defaultName,
      filters: [
        {
          name: 'Tulist Document',
          extensions: ['tulist'],
        },
      ],
    });

    if (!selectedPath) {
      return {
        saved: false,
        filePath: suggestedPath ?? null,
        title,
      };
    }

    const finalPath = ensureTulistExtension(selectedPath);
    await writeTextFile(finalPath, serialized);

    return {
      saved: true,
      filePath: finalPath,
      title: deriveTitleFromPath(finalPath, title),
      payload,
    };
  }

  // Fallback unduhan browser saat diuji di luar Tauri WebView
  const blob = new Blob([serialized], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const safeName = `${(title.trim() || 'Dokumen Baru').replace(/[\\/:*?"<>|]/g, '_')}.tulist`;
  anchor.href = url;
  anchor.download = safeName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);

  return {
    saved: true,
    filePath: suggestedPath ?? null,
    title: deriveTitleFromPath(safeName, title),
    payload,
  };
}

export async function saveTulistDocument(
  title: string,
  doc: JSONContent,
  currentFilePath: string | null,
  forceDialog = false
): Promise<SaveTulistResult> {
  if (!forceDialog && currentFilePath && isTauriRuntime()) {
    const payload = buildTulistPayload(title, doc);
    const { writeTextFile } = await import('@tauri-apps/plugin-fs');
    await writeTextFile(currentFilePath, JSON.stringify(payload, null, 2));
    return {
      saved: true,
      filePath: currentFilePath,
      title,
      payload,
    };
  }

  return saveTulistAs(title, doc, currentFilePath);
}
//open file 

function parseTulistContent(rawText: string, fileNameHint?: string): {
  title: string;
  doc: JSONContent;
} {
  const parsed = JSON.parse(rawText) as {
    title?: unknown;
    doc?: unknown;
    type?: unknown;
    content?: unknown;
  };

  if (parsed && typeof parsed === 'object' && parsed.doc && typeof parsed.doc === 'object') {
    const title =
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim()
        : fileNameHint
          ? deriveTitleFromPath(fileNameHint)
          : 'Dokumen Baru';

    return {
      title,
      doc: parsed.doc as JSONContent,
    };
  }

  // Fallback jika file berisi objek JSONContent Tiptap langsung
  if (parsed && typeof parsed === 'object' && parsed.type === 'doc') {
    return {
      title: fileNameHint ? deriveTitleFromPath(fileNameHint) : 'Dokumen Baru',
      doc: parsed as unknown as JSONContent,
    };
  }

  throw new Error('Format berkas .tulist tidak valid.');
}

function pickTulistFileViaBrowser(): Promise<{ name: string; text: string } | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.tulist,application/json';

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const text = await file.text();
      resolve({ name: file.name, text });
    };

    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function openTulistDocument(
  fallbackTitle = 'Dokumen Baru'
): Promise<OpenTulistResult> {
  if (isTauriRuntime()) {
    const [{ open }, { readTextFile }] = await Promise.all([
      import('@tauri-apps/plugin-dialog'),
      import('@tauri-apps/plugin-fs'),
    ]);

    const selected = await open({
      multiple: false,
      directory: false,
      filters: [
        {
          name: 'Tulist Document',
          extensions: ['tulist'],
        },
      ],
    });

    const filePath = Array.isArray(selected) ? selected[0] ?? null : selected;
    if (!filePath) {
      return {
        opened: false,
        filePath: null,
        title: fallbackTitle,
        doc: null,
      };
    }

    const rawText = await readTextFile(filePath);
    const { title, doc } = parseTulistContent(rawText, filePath);

    return {
      opened: true,
      filePath,
      title,
      doc,
    };
  }

  const picked = await pickTulistFileViaBrowser();
  if (!picked) {
    return {
      opened: false,
      filePath: null,
      title: fallbackTitle,
      doc: null,
    };
  }

  const { title, doc } = parseTulistContent(picked.text, picked.name);
  return {
    opened: true,
    filePath: null,
    title,
    doc,
  };
}