import { EditorContent, useEditor, useEditorState, type Editor, type JSONContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
   Bold,
   Heading2,
   Heading3,
   Italic,
   Link2,
   List,
   ListOrdered,
   Quote,
   Underline,
   type LucideIcon,
} from 'lucide-react';
import { useEffect, useState, type KeyboardEvent, type ReactElement } from 'react';
import Button from '@/components/ui/Button';
import TextField from '@/components/ui/TextField';
import { cn } from '@/lib/common/utils';
import { getSafeBlogUrl } from '@/lib/community/blogPostFormat';
import { BLOG_BODY_CLASSES } from './BlogArticle';

interface BlogRichTextEditorProps {
   initialContent: JSONContent;
   onChange: (content: JSONContent) => void;
   disabled: boolean;
}

interface FormatAction {
   label: string;
   icon: LucideIcon;
   node: string;
   level?: 2 | 3;
   apply: (editor: Editor) => boolean;
}

const FORMAT_ACTIONS: FormatAction[] = [
   { label: 'In đậm', icon: Bold, node: 'bold', apply: (editor) => editor.chain().focus().toggleBold().run() },
   {
      label: 'In nghiêng',
      icon: Italic,
      node: 'italic',
      apply: (editor) => editor.chain().focus().toggleItalic().run(),
   },
   {
      label: 'Gạch chân',
      icon: Underline,
      node: 'underline',
      apply: (editor) => editor.chain().focus().toggleUnderline().run(),
   },
   {
      label: 'Tiêu đề cấp 2',
      icon: Heading2,
      node: 'heading',
      level: 2,
      apply: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
   },
   {
      label: 'Tiêu đề cấp 3',
      icon: Heading3,
      node: 'heading',
      level: 3,
      apply: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
   },
   {
      label: 'Danh sách dấu đầu dòng',
      icon: List,
      node: 'bulletList',
      apply: (editor) => editor.chain().focus().toggleBulletList().run(),
   },
   {
      label: 'Danh sách đánh số',
      icon: ListOrdered,
      node: 'orderedList',
      apply: (editor) => editor.chain().focus().toggleOrderedList().run(),
   },
   {
      label: 'Trích dẫn',
      icon: Quote,
      node: 'blockquote',
      apply: (editor) => editor.chain().focus().toggleBlockquote().run(),
   },
];

const EXTENSIONS = [
   StarterKit.configure({
      heading: { levels: [2, 3] },
      code: false,
      codeBlock: false,
      link: {
         openOnClick: false,
         autolink: false,
         linkOnPaste: false,
         isAllowedUri: (url) => getSafeBlogUrl(url) !== null,
      },
   }),
];

export default function BlogRichTextEditor({
   initialContent,
   onChange,
   disabled,
}: BlogRichTextEditorProps): ReactElement {
   const [showLink, setShowLink] = useState<boolean>(false);
   const [linkUrl, setLinkUrl] = useState<string>('');
   const [linkError, setLinkError] = useState<string>('');
   const editor = useEditor({
      extensions: EXTENSIONS,
      content: initialContent,
      editable: !disabled,
      editorProps: {
         attributes: {
            id: 'article-content',
            role: 'textbox',
            'aria-multiline': 'true',
            'aria-labelledby': 'article-content-label',
            class: cn(BLOG_BODY_CLASSES, 'min-h-64 px-4 py-3 focus:outline-none'),
         },
      },
      onUpdate: ({ editor }) => onChange(editor.getJSON()),
   });
   const editorState = useEditorState({
      editor,
      selector: ({ editor }) => ({
         activeFormats: FORMAT_ACTIONS.map((formatAction) =>
            Boolean(
               editor?.isActive(formatAction.node, formatAction.level ? { level: formatAction.level } : undefined),
            ),
         ),
         canLink: Boolean(editor && (!editor.state.selection.empty || editor.isActive('link'))),
         isLinkActive: Boolean(editor?.isActive('link')),
      }),
   });

   useEffect((): void => {
      editor?.setEditable(!disabled, false);
   }, [disabled, editor]);

   function openLink(): void {
      const currentUrl: unknown = editor?.getAttributes('link').href;
      setLinkUrl(typeof currentUrl === 'string' ? currentUrl : '');
      setLinkError('');
      setShowLink(true);
   }

   function applyLink(): void {
      const href: string | null = getSafeBlogUrl(linkUrl.trim());
      if (href === null) {
         setLinkError('Nhập URL bắt đầu bằng https:// hoặc http://.');
         return;
      }
      editor?.chain().focus().extendMarkRange('link').setLink({ href }).run();
      setShowLink(false);
   }

   function removeLink(): void {
      editor?.chain().focus().extendMarkRange('link').unsetLink().run();
      setShowLink(false);
   }

   function handleLinkKey(keyboardEvent: KeyboardEvent<HTMLDivElement>): void {
      if (keyboardEvent.key === 'Enter' && keyboardEvent.target instanceof HTMLInputElement) {
         keyboardEvent.preventDefault();
         applyLink();
      }
   }

   return (
      <div className="space-y-1">
         <p id="article-content-label" className="text-sm font-semibold text-ink-700">
            Nội dung bài viết
         </p>
         <div className="rounded-xl border border-ink-200 bg-white focus-within:ring-2 focus-within:ring-brand-200">
            <div
               role="group"
               aria-label="Định dạng bài viết"
               className="flex flex-wrap gap-1 rounded-t-xl border-b border-ink-200 bg-ink-50 p-2"
            >
               {FORMAT_ACTIONS.map((formatAction, index) => (
                  <button
                     key={formatAction.label}
                     type="button"
                     title={formatAction.label}
                     aria-label={formatAction.label}
                     aria-pressed={editorState?.activeFormats[index] ?? false}
                     disabled={!editor || disabled}
                     className="grid size-9 place-items-center rounded-md text-ink-700 hover:bg-ink-100 aria-pressed:bg-brand-100 aria-pressed:text-brand-800 disabled:opacity-40"
                     onMouseDown={(mouseEvent) => mouseEvent.preventDefault()}
                     onClick={() => editor && formatAction.apply(editor)}
                  >
                     <formatAction.icon className="size-4" aria-hidden="true" />
                  </button>
               ))}
               <button
                  type="button"
                  title="Thêm hoặc sửa liên kết cho đoạn văn bản đã chọn"
                  aria-label="Liên kết"
                  aria-expanded={showLink}
                  disabled={!editorState?.canLink || disabled}
                  className="grid size-9 place-items-center rounded-md text-ink-700 hover:bg-ink-100 aria-expanded:bg-brand-100 disabled:opacity-40"
                  onMouseDown={(mouseEvent) => mouseEvent.preventDefault()}
                  onClick={openLink}
               >
                  <Link2 className="size-4" aria-hidden="true" />
               </button>
            </div>
            {showLink && (
               <div className="flex flex-wrap items-end gap-2 border-b border-ink-200 p-3" onKeyDown={handleLinkKey}>
                  <div className="min-w-48 flex-1">
                     <TextField
                        id="article-link-url"
                        label="URL liên kết"
                        value={linkUrl}
                        onChange={setLinkUrl}
                        error={linkError}
                        maxLength={2048}
                        disabled={disabled}
                     />
                  </div>
                  <Button size="sm" disabled={disabled} onClick={applyLink}>
                     Áp dụng
                  </Button>
                  {editorState?.isLinkActive && (
                     <Button size="sm" variant="secondary" disabled={disabled} onClick={removeLink}>
                        Bỏ liên kết
                     </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => setShowLink(false)}>
                     Đóng
                  </Button>
               </div>
            )}
            <EditorContent editor={editor} />
         </div>
      </div>
   );
}
