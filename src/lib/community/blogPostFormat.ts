import type { JSONContent } from '@tiptap/react';
import type { BlogPostStatus } from '@/types/community/blogPost';

export const BLOG_STATUS_LABELS: Record<BlogPostStatus, string> = {
   DRAFT: 'Bản nháp',
   PUBLISHED: 'Đã xuất bản',
   ARCHIVED: 'Đã lưu trữ',
};

export const EMPTY_BLOG_CONTENT: JSONContent = { type: 'doc', content: [{ type: 'paragraph' }] };

export function getSafeBlogUrl(value: unknown): string | null {
   if (typeof value !== 'string' || !/^https?:\/\//i.test(value) || value.length > 2048) {
      return null;
   }
   try {
      const url = new URL(value);
      return url.hostname && !url.username && !url.password ? value : null;
   } catch {
      return null;
   }
}

export function blogContentHasText(content: JSONContent): boolean {
   return Boolean(content.text?.trim()) || Boolean(content.content?.some(blogContentHasText));
}
