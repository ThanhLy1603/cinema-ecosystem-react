import type { BlogCommentStatus } from '@/types/community/blogComment';

export function blogCommentPagesKey(slug: string): readonly ['blog-comments', string] {
   return ['blog-comments', slug];
}

export function adminBlogCommentPagesKey(postId: number): readonly ['admin-blog-comments', number] {
   return ['admin-blog-comments', postId];
}

export function adminBlogCommentsKey(
   postId: number,
   status: BlogCommentStatus | undefined,
   page: number,
): readonly ['admin-blog-comments', number, BlogCommentStatus | undefined, number] {
   return [...adminBlogCommentPagesKey(postId), status, page];
}
