// src/editor/MainDocumentEditor.tsx
import React, { useEffect,useCallback, useRef } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import { buildMainEditorExtensions } from './mainEditorExtensions';
import { TulistPageBreak } from './extensions/TulistPageBreak';

interface MainDocumentEditorProps {
  initialContent?: string;
  onEditorReady: (editor: Editor | null) => void;
  onContentChange: (html: string, plainText: string) => void;
  onSlashChange: (isSlash: boolean) => void;
  onFocusEditor?: () => void;
}

export function MainDocumentEditor({
  initialContent = '<p></p>',
  onEditorReady,
  onContentChange,
  onSlashChange,
  onFocusEditor,
  
}: MainDocumentEditorProps) {
  const editor = useEditor({
    extensions: buildMainEditorExtensions('Mulai menulis dokumen di Main Editor...'),
    content: initialContent,
    autofocus: 'end',
    onUpdate: ({ editor: currentEditor }) => {
      onContentChange(currentEditor.getHTML(), currentEditor.getText());
      const textBefore = currentEditor.state.selection.$from.parent.textContent;
      onSlashChange(textBefore.endsWith('/'));
    },
    onFocus: () => {
      onFocusEditor?.();
    },
  });

  useEffect(() => {
    if (!editor) return;
    onEditorReady(editor);
    return () => {
      onEditorReady(null);
    };
  }, [editor, onEditorReady,TulistPageBreak,]);
//--
const onEditorReadyRef = useRef(onEditorReady);
onEditorReadyRef.current = onEditorReady;

useEffect(() => {
  if (!editor) return;
  onEditorReadyRef.current(editor);
  return () => {
    onEditorReadyRef.current(null);
  };
}, [editor]);
//--
const syncImageStyles = useCallback((currentEditor: Editor) => {
  const dom = currentEditor.view.dom;
  const imgs = dom.querySelectorAll<HTMLImageElement>('img');
  imgs.forEach((imgEl) => {
    const w = imgEl.getAttribute('data-width');
    const h = imgEl.getAttribute('data-height');
    const cropRaw = imgEl.getAttribute('data-crop-rect');

    imgEl.style.width = w ? `${Number(w)}px` : '';
    imgEl.style.height = h ? `${Number(h)}px` : '';

    if (cropRaw) {
      try {
    const c = JSON.parse(cropRaw) as { x?: number; y?: number; width?: number; height?: number };
    const top = Math.max(0, c.y ?? 0);
    const left = Math.max(0, c.x ?? 0);
    const right = Math.max(0, 100 - (left + (c.width ?? 100)));
    const bottom = Math.max(0, 100 - (top + (c.height ?? 100)));
    const isFullCrop = top === 0 && left === 0 && right === 0 && bottom === 0;
    imgEl.style.clipPath = isFullCrop ? '' : `inset(${top}% ${right}% ${bottom}% ${left}%)`;
  } catch {
    imgEl.style.clipPath = '';
  }
} else {
  imgEl.style.clipPath = '';
}
  });
}, []);
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
  if (!editor) return;
  const target = e.target as HTMLElement;
  if (e.target === e.currentTarget || target.classList.contains('ProseMirror')) {
    if (!editor.isFocused) {
      editor.chain().focus(editor.isEmpty ? 'start' : 'end').run();
    }
    }
  };

  return (
    <div onClick={handleCanvasClick} className="min-h-[880px] cursor-text">
      <EditorContent
        editor={editor}
        className="prose prose-slate max-w-none focus:outline-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:leading-relaxed prose-p:text-slate-700"
      />
    </div>
  );
}