// src/editor/MainDocumentEditor.tsx
import React, { useEffect } from 'react';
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
  });

  useEffect(() => {
    if (!editor) return;
    onEditorReady(editor);
    return () => {
      onEditorReady(null);
    };
  }, [editor, onEditorReady]);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="min-h-[680px] rounded-xl border border-slate-200/70 bg-white px-4 py-3"
    >
      <EditorContent
        editor={editor}
        className="prose prose-slate max-w-none focus:outline-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:leading-relaxed prose-p:text-slate-700"
      />
    </div>
  );
}