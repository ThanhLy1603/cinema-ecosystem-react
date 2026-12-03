import type { BlogPostStatus } from '@/types/community/blogPost';

export const PUBLIC_BLOG_KEY = ['public-blog'] as const;
export const ADMIN_BLOG_LIST_KEY = ['admin-blog', 'list'] as const;

export function publishedBlogPostsKey(page: number): readonly ['public-blog', 'list', number] {
   return [...PUBLIC_BLOG_KEY, 'list', page];
}

export function publishedBlogPostKey(slug: string): readonly ['public-blog', 'detail', string] {
   return [...PUBLIC_BLOG_KEY, 'detail', slug];
}

export function adminBlogPostsKey(
   status: BlogPostStatus | undefined,
   page: number,
): readonly ['admin-blog', 'list', BlogPostStatus | undefined, number] {
   return [...ADMIN_BLOG_LIST_KEY, status, page];
}

export function adminBlogPostKey(postId: number): readonly ['admin-blog', 'detail', number] {
   return ['admin-blog', 'detail', postId];
}
