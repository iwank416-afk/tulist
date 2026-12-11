// src/editor/MainDocumentEditor.tsx
import React, { useEffect, useRef } from 'react';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import { TaskList, TaskItem } from '@tiptap/extension-list';

interface MainDocumentEditorProps {
  initialContent?: string;
  onEditorReady: (editorInstance: Editor | null) => void;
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
  const wrapperRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content: initialContent,
    onUpdate: ({ editor: currentEditor }) => {
      const html = currentEditor.getHTML();
      const plainText = currentEditor.getText();
      onContentChange(html, plainText);

      const textBefore = currentEditor.state.selection.$from.parent.textContent;
      onSlashChange(textBefore.endsWith('/'));
    },
    onFocus: () => {
      onFocusEditor?.();
    },
    editorProps: {
      attributes: {
        class: 'prose prose-slate max-w-none focus:outline-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:leading-relaxed prose-p:text-slate-700 min-h-[500px] w-full outline-none',
      },
      // Mencegah Tiptap melakukan auto-scroll paksa yang membuat kursor melompat
      handleScrollToSelection: () => {
        return true; // false = biarkan browser menangani scroll secara natural
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    onEditorReady(editor);
    return () => {
      onEditorReady(null);
    };
  }, [editor, onEditorReady]);

  const handleWrapperClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Cegah klik bocor ke kertas A4
    onFocusEditor?.();

    // Hanya fokus jika yang diklik adalah area kosong pembungkus (bukan teks di dalam editor)
    if (e.target === wrapperRef.current && editor) {
      editor.commands.focus('end'); // Fokus ke akhir teks jika area kosong diklik
    }
  };

  return (
    <div
      ref={wrapperRef}
      onClick={handleWrapperClick}
      className="w-full relative z-10 bg-white min-h-[600px] cursor-text"
    >
      <EditorContent editor={editor} />
    </div>
  );
}