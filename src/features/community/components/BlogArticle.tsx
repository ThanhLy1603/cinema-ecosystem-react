import type { JSONContent } from '@tiptap/react';
import { Fragment, type ReactElement, type ReactNode } from 'react';
import { formatDisplayDate, toVietnamDate } from '@/lib/common/vietnamTime';
import { getSafeBlogUrl } from '@/lib/community/blogPostFormat';

export const BLOG_BODY_CLASSES: string =
   'wrap-anywhere space-y-4 text-base leading-relaxed text-ink-800 [&_h2]:mt-7 [&_h2]:text-2xl [&_h2]:font-extrabold [&_h2]:text-ink-900 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-ink-900 [&_p]:whitespace-pre-wrap [&_ul]:list-disc [&_ol]:list-decimal [&_ol]:pl-7 [&_ul]:pl-7 [&_li]:my-1 [&_blockquote]:border-l-4 [&_blockquote]:border-brand-400 [&_blockquote]:pl-4 [&_blockquote]:italic [&_a]:font-medium [&_a]:text-brand-700 [&_a]:underline [&_hr]:my-6 [&_hr]:border-ink-200';

interface BlogArticleProps {
   title: string;
   summary?: string | null;
   thumbnailUrl?: string | null;
   content: JSONContent;
   authorName?: string | null;
   publishedAt?: string | null;
   isPreview?: boolean;
}

function renderText(jsonContent: JSONContent): ReactNode {
   return (jsonContent.marks ?? []).reduce<ReactNode>((text, mark) => {
      switch (mark.type) {
         case 'bold':
            return <strong>{text}</strong>;
         case 'italic':
            return <em>{text}</em>;
         case 'underline':
            return <u>{text}</u>;
         case 'strike':
            return <s>{text}</s>;
         case 'link': {
            const href: string | null = getSafeBlogUrl(mark.attrs?.href);
            return href ? (
               <a href={href} rel="noopener noreferrer" target="_blank">
                  {text}
               </a>
            ) : (
               text
            );
         }
         default:
            return text;
      }
   }, jsonContent.text);
}

function renderNode(jsonContent: JSONContent): ReactNode {
   const children: ReactNode = jsonContent.content?.map((child, index) => (
      <Fragment key={index}>{renderNode(child)}</Fragment>
   ));
   switch (jsonContent.type) {
      case 'doc':
         return children;
      case 'paragraph':
         return <p>{children ?? <br />}</p>;
      case 'heading':
         return jsonContent.attrs?.level === 3 ? <h3>{children}</h3> : <h2>{children}</h2>;
      case 'bulletList':
         return <ul>{children}</ul>;
      case 'orderedList':
         return <ol start={jsonContent.attrs?.start}>{children}</ol>;
      case 'listItem':
         return <li>{children}</li>;
      case 'blockquote':
         return <blockquote>{children}</blockquote>;
      case 'horizontalRule':
         return <hr />;
      case 'hardBreak':
         return <br />;
      case 'text':
         return renderText(jsonContent);
      default:
         return null;
   }
}

export default function BlogArticle({
   title,
   summary,
   thumbnailUrl,
   content,
   authorName,
   publishedAt,
   isPreview,
}: BlogArticleProps): ReactElement {
   const coverUrl: string | null = getSafeBlogUrl(thumbnailUrl);
   const Title = isPreview ? 'h2' : 'h1';

   return (
      <article className="overflow-hidden rounded-2xl border border-ink-200 bg-white shadow-card">
         {coverUrl && <img src={coverUrl} alt="" className="aspect-video max-h-[28rem] w-full object-cover" />}
         <div className="space-y-7 p-5 sm:p-10">
            <header className="space-y-3">
               <Title className="wrap-anywhere text-3xl font-extrabold leading-tight text-ink-900 sm:text-4xl">
                  {title || 'Bài viết chưa có tiêu đề'}
               </Title>
               {summary && (
                  <p className="wrap-anywhere whitespace-pre-line text-lg leading-relaxed text-ink-700">{summary}</p>
               )}
               {(authorName || publishedAt) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-600">
                     {authorName && <span className="font-semibold text-ink-800">{authorName}</span>}
                     {publishedAt && (
                        <time dateTime={publishedAt}>{formatDisplayDate(toVietnamDate(publishedAt))}</time>
                     )}
                  </div>
               )}
            </header>
            <div className={BLOG_BODY_CLASSES}>{renderNode(content)}</div>
         </div>
      </article>
   );
}
