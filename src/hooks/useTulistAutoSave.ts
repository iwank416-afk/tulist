// src/hooks/useTulistAutoSave.ts
import { useEffect, useRef } from 'react';
import type { JSONContent } from '@tiptap/react';

interface UseTulistAutoSaveOptions {
  docJson: JSONContent | null;
  isDirty: boolean;
  delayMs?: number;
  onAutoSave: (snapshot: JSONContent) => Promise<void> | void;
}

export function useTulistAutoSave({
  docJson,
  isDirty,
  delayMs = 1500,
  onAutoSave,
}: UseTulistAutoSaveOptions) {
  const latestDocRef = useRef<JSONContent | null>(docJson);
  const callbackRef = useRef(onAutoSave);

  latestDocRef.current = docJson;
  callbackRef.current = onAutoSave;

  useEffect(() => {
    if (!isDirty || !latestDocRef.current) return;

    const timer = window.setTimeout(() => {
      if (latestDocRef.current) {
        void callbackRef.current(latestDocRef.current);
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isDirty, docJson, delayMs]);
}