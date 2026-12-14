// src/components/tulist/TulistGlitchCaret.tsx
import React, { useCallback, useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';

interface TulistGlitchCaretProps {
  editor: Editor | null;
  paperRef: React.RefObject<HTMLDivElement | null>;
  zoom: number;
  isFocused: boolean;
}

interface CaretCoords {
  left: number;
  top: number;
  height: number;
}

export function TulistGlitchCaret({
  editor,
  paperRef,
  zoom,
  isFocused,
}: TulistGlitchCaretProps) {
  const [coords, setCoords] = useState<CaretCoords | null>(null);

  const updateCaretPosition = useCallback(() => {
    const paperEl = paperRef.current;
    if (!editor || !paperEl || !isFocused || editor.isDestroyed) {
      setCoords(null);
      return;
    }

    try {
      const { from } = editor.state.selection;
      const posCoords = editor.view.coordsAtPos(from);
      const paperRect = paperEl.getBoundingClientRect();
      const scale = zoom / 100 || 1;

      const left = (posCoords.left - paperRect.left) / scale + 1;
      const top = (posCoords.top - paperRect.top) / scale;
      const height = Math.max(16, (posCoords.bottom - posCoords.top) / scale);

      setCoords({ left, top, height });
    } catch {
      setCoords(null);
    }
  }, [editor, paperRef, zoom, isFocused]);

  useEffect(() => {
    if (!editor || !isFocused) {
      setCoords(null);
      return;
    }

    updateCaretPosition();

    const handleChange = () => {
      requestAnimationFrame(updateCaretPosition);
    };

    editor.on('selectionUpdate', handleChange);
    editor.on('update', handleChange);
    editor.on('focus', handleChange);
    window.addEventListener('resize', handleChange);

    return () => {
      editor.off('selectionUpdate', handleChange);
      editor.off('update', handleChange);
      editor.off('focus', handleChange);
      window.removeEventListener('resize', handleChange);
    };
  }, [editor, isFocused, updateCaretPosition]);

  if (!coords || !isFocused) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        left: `${coords.left}px`,
        top: `${coords.top}px`,
        height: `${coords.height}px`,
      }}
      className="tulist-glitch-caret pointer-events-none absolute z-10 w-[1.5px]"
    >
      <span className="tulist-glitch-caret-core block w-full h-full bg-[#fe2c55] rounded-full" />
    </div>
  );
}