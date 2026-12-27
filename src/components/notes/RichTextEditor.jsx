import { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Placeholder from '@tiptap/extension-placeholder';
import { common, createLowlight } from 'lowlight';
import {
  Bold,
  Check,
  CheckSquare,
  Code,
  FileCode2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Underline as UnderlineIcon,
  Unlink,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const lowlight = createLowlight(common);

function ToolbarButton({
  active = false,
  disabled = false,
  onClick,
  label,
  children,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]/70'
          : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] border border-transparent'
      }`}
    >
      {children}
    </button>
  );
}

function normalizeUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function RichTextEditor({ value = '', onChange, placeholder = '' }) {
  const { t } = useTranslation();
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        link: false,
        underline: false,
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow',
          target: '_blank',
        },
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      CodeBlockLowlight.configure({
        lowlight,
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          'note-prose focus:outline-none min-h-[220px] sm:min-h-[260px] px-4 py-3.5 text-base sm:text-sm text-[#0F172A]',
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    const currentHtml = editor.getHTML();
    if (value !== currentHtml && !(value === '' && editor.isEmpty)) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white min-h-[260px] animate-pulse" />
    );
  }

  const openLinkInput = () => {
    const previousUrl = editor.getAttributes('link').href || '';
    setLinkUrl(previousUrl);
    setLinkOpen(true);
  };

  const applyLink = () => {
    const normalized = normalizeUrl(linkUrl);
    if (!normalized) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
    } else {
      editor
        .chain()
        .focus()
        .extendMarkRange('link')
        .setLink({ href: normalized })
        .run();
    }
    setLinkOpen(false);
    setLinkUrl('');
  };

  const unsetLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkOpen(false);
    setLinkUrl('');
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden focus-within:ring-4 focus-within:ring-[#6366F1]/15 focus-within:border-[#6366F1] transition-all">
      <div
        role="toolbar"
        aria-label={t('notes.editor.toolbarLabel')}
        className="flex items-center gap-1 p-2 border-b border-slate-200 bg-[#F8FAFC] overflow-x-auto"
      >
        <ToolbarButton
          label={t('notes.editor.bold')}
          active={editor.isActive('bold')}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.italic')}
          active={editor.isActive('italic')}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.underline')}
          active={editor.isActive('underline')}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-4 w-4" />
        </ToolbarButton>

        <span className="w-px h-5 bg-slate-200 mx-0.5 shrink-0" />

        <ToolbarButton
          label={t('notes.editor.heading1')}
          active={editor.isActive('heading', { level: 1 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          <Heading1 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.heading2')}
          active={editor.isActive('heading', { level: 2 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.heading3')}
          active={editor.isActive('heading', { level: 3 })}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="h-4 w-4" />
        </ToolbarButton>

        <span className="w-px h-5 bg-slate-200 mx-0.5 shrink-0" />

        <ToolbarButton
          label={t('notes.editor.bulletList')}
          active={editor.isActive('bulletList')}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.orderedList')}
          active={editor.isActive('orderedList')}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.taskList')}
          active={editor.isActive('taskList')}
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <CheckSquare className="h-4 w-4" />
        </ToolbarButton>

        <span className="w-px h-5 bg-slate-200 mx-0.5 shrink-0" />

        <ToolbarButton
          label={t('notes.editor.blockquote')}
          active={editor.isActive('blockquote')}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.inlineCode')}
          active={editor.isActive('code')}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.codeBlock')}
          active={editor.isActive('codeBlock')}
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        >
          <FileCode2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          label={t('notes.editor.horizontalRule')}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="h-4 w-4" />
        </ToolbarButton>

        <span className="w-px h-5 bg-slate-200 mx-0.5 shrink-0" />

        <ToolbarButton
          label={t('notes.editor.link')}
          active={editor.isActive('link') || linkOpen}
          onClick={openLinkInput}
        >
          <Link2 className="h-4 w-4" />
        </ToolbarButton>
        {editor.isActive('link') && (
          <ToolbarButton
            label={t('notes.editor.unlink')}
            onClick={unsetLink}
          >
            <Unlink className="h-4 w-4" />
          </ToolbarButton>
        )}
      </div>

      {linkOpen && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200 bg-slate-50/70">
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              } else if (e.key === 'Escape') {
                setLinkOpen(false);
              }
            }}
            placeholder={t('notes.editor.linkPlaceholder')}
            aria-label={t('notes.editor.linkPlaceholder')}
            className="flex-1 min-w-0 h-9 sm:h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-base sm:text-xs text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#6366F1]"
          />
          <button
            type="button"
            onClick={applyLink}
            aria-label={t('notes.editor.applyLink')}
            className="h-8 w-8 rounded-lg bg-[#6366F1] text-white hover:bg-[#4F46E5] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setLinkOpen(false)}
            aria-label={t('common.close')}
            className="h-8 w-8 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
}
