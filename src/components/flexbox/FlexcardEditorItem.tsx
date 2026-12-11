// src/components/tulist/FlexcardEditorItem.tsx
import React, { useEffect, useRef } from 'react';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import { TaskList, TaskItem } from '@tiptap/extension-list';
//import { DocSectionItem } from '../tulist/TulistBlockDndWrapper';
import { FlexSectionItem } from './flexboxTypes';

interface FlexcardEditorItemProps {
 item: FlexSectionItem;
  isActive: boolean;
  isNewlyAdded?: boolean;
  onSelect: (id: string) => void;
  onContentChange: (id: string, html: string, plainText: string) => void;
  onEditorReady: (id: string, editorInstance: Editor | null) => void;
  onSlashChange: (isSlash: boolean) => void;
}

export function FlexcardEditorItem({
  item,
  isActive,
  isNewlyAdded = false,
  onSelect,
  onContentChange,
  onEditorReady,
  onSlashChange,
}: FlexcardEditorItemProps) {
  const placedAtNewRef = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false }),
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content: item.html || '<p></p>',
    onUpdate: ({ editor: currentEditor }) => {
      const html = currentEditor.getHTML();
      const plainText = currentEditor.getText();
      onContentChange(item.id, html, plainText);

      if (isActive) {
        const textBefore = currentEditor.state.selection.$from.parent.textContent;
        onSlashChange(textBefore.endsWith('/'));
      }
    },
    onFocus: () => {
      onSelect(item.id);
    },
  });

  useEffect(() => {
    if (!editor) return;
    onEditorReady(item.id, editor);
    return () => {
      onEditorReady(item.id, null);
    };
  }, [editor, item.id, onEditorReady]);

  // Fokus ke akhir hanya sekali saat flexcard baru dibuat
  useEffect(() => {
    if (!editor || !isNewlyAdded || placedAtNewRef.current) return;
    placedAtNewRef.current = true;
    editor.commands.focus('end');
  }, [editor, isNewlyAdded]);

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item.id);
        // Jangan paksa focus('end') agar klik di posisi mana pun mengikuti kursor user
        if (!editor?.isFocused) {
          editor?.commands.focus();
        }
      }}
      className="px-3 pb-3 pt-1 rounded-xl border border-slate-200/75 bg-slate-50/40"
    >
      <EditorContent
        editor={editor}
        className="prose prose-slate max-w-none focus:outline-none prose-headings:font-bold prose-headings:text-slate-900 prose-p:leading-relaxed prose-p:text-slate-700"
      />
    </div>
  );
}