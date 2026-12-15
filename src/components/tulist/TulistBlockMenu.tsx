// src/components/tulist/TulistBlockMenu.tsx
import React, { useEffect, useState } from 'react';
import type { Editor } from '@tiptap/react';
import { ChevronDown } from 'lucide-react';

interface TulistBlockMenuProps {
  editor: Editor | null;
}

type BlockActionKey =
  | 'paragraph'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bulletList'
  | 'orderedList'
  | 'taskList'
  | 'blockquote'
  | 'codeBlock'
  | 'horizontalRule';

interface BlockOption {
  key: BlockActionKey;
  label: string;
  shortcut?: string;
  group: 'text' | 'heading' | 'list' | 'special';
  previewClass?: string;
}

const BLOCK_OPTIONS: BlockOption[] = [
  { key: 'paragraph', label: 'Paragraf', group: 'text', previewClass: 'text-xs' },
  {
    key: 'h1',
    label: 'Heading 1',
    shortcut: '#',
    group: 'heading',
    previewClass: 'text-sm font-bold',
  },
  {
    key: 'h2',
    label: 'Heading 2',
    shortcut: '##',
    group: 'heading',
    previewClass: 'text-xs font-bold',
  },
  {
    key: 'h3',
    label: 'Heading 3',
    shortcut: '###',
    group: 'heading',
    previewClass: 'text-xs font-semibold',
  },
  { key: 'bulletList', label: 'Bullet List', shortcut: '-', group: 'list' },
  { key: 'orderedList', label: 'Numbered List', shortcut: '1.', group: 'list' },
  { key: 'taskList', label: 'Checklist', shortcut: '[]', group: 'list' },
  { key: 'blockquote', label: 'Quote', shortcut: '>', group: 'special' },
  { key: 'codeBlock', label: 'Code Block', shortcut: '```', group: 'special' },
  { key: 'horizontalRule', label: 'Garis Pemisah', shortcut: '---', group: 'special' },
];

function getActiveBlockKey(editor: Editor): BlockActionKey {
  if (editor.isActive('heading', { level: 1 })) return 'h1';
  if (editor.isActive('heading', { level: 2 })) return 'h2';
  if (editor.isActive('heading', { level: 3 })) return 'h3';
  if (editor.isActive('bulletList')) return 'bulletList';
  if (editor.isActive('orderedList')) return 'orderedList';
  if (editor.isActive('taskList')) return 'taskList';
  if (editor.isActive('blockquote')) return 'blockquote';
  if (editor.isActive('codeBlock')) return 'codeBlock';
  return 'paragraph';
}

export function TulistBlockMenu({ editor }: TulistBlockMenuProps) {
  const [open, setOpen] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const refresh = () => {
      if (!editor.isDestroyed) setTick((t) => t + 1);
    };
    editor.on('selectionUpdate', refresh);
    editor.on('transaction', refresh);
    return () => {
      editor.off('selectionUpdate', refresh);
      editor.off('transaction', refresh);
    };
  }, [editor]);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = () => setOpen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('click', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!editor || editor.isDestroyed) {
    return null;
  }

  const activeKey = getActiveBlockKey(editor);
  const activeLabel =
    BLOCK_OPTIONS.find((item) => item.key === activeKey)?.label ?? 'Paragraf';

  const applyBlock = (key: BlockActionKey) => {
    const chain = editor.chain().focus();
    switch (key) {
      case 'paragraph':
        chain.setParagraph().run();
        break;
      case 'h1':
        chain.toggleHeading({ level: 1 }).run();
        break;
      case 'h2':
        chain.toggleHeading({ level: 2 }).run();
        break;
      case 'h3':
        chain.toggleHeading({ level: 3 }).run();
        break;
      case 'bulletList':
        chain.toggleBulletList().run();
        break;
      case 'orderedList':
        chain.toggleOrderedList().run();
        break;
      case 'taskList': {
        const taskChain = chain as unknown as {
          toggleTaskList?: () => { run: () => boolean };
        };
        taskChain.toggleTaskList?.().run();
        break;
      }
      case 'blockquote':
        chain.toggleBlockquote().run();
        break;
      case 'codeBlock':
        chain.toggleCodeBlock().run();
        break;
      case 'horizontalRule':
        chain.setHorizontalRule().run();
        break;
    }
    setOpen(false);
  };

  return (
    <div
      className="relative inline-block shrink-0"
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
        className="h-7 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
      >
        <span className="max-w-[110px] truncate">{activeLabel}</span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0"/>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-1.5 w-52 rounded-xl bg-white py-1.5 shadow-xl border border-slate-200 z-50">
          {BLOCK_OPTIONS.map((opt, idx) => {
            const isSelected = opt.key === activeKey && opt.key !== 'horizontalRule';
            const prevGroup = idx > 0 ? BLOCK_OPTIONS[idx - 1].group : opt.group;
            const showDivider = idx > 0 && opt.group !== prevGroup;

            return (
              <React.Fragment key="{opt.key}">
                {showDivider && <div className="my-1 border-t border-slate-100" />}
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyBlock(opt.key)}
                  className={`w-full px-3 py-1.5 text-left flex items-center justify-between ${
                    isSelected
                      ? 'bg-sky-50 text-sky-700 font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className={opt.previewClass ?? 'text-xs'}>{opt.label}</span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {isSelected ? '●' : opt.shortcut ?? ''}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}