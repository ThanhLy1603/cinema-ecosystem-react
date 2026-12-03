import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { ApiResponse, PageResponse } from '@/types/common/api';
import type { AdminBlogComment, BlogCommentStatus, BlogCommentStatusRequest } from '@/types/community/blogComment';
import type { DiscussionCommentRequest, DiscussionCommentThread } from '@/types/community/discussionComment';

function blogCommentsPath(slug: string): string {
   return `/community/blog/${encodeURIComponent(slug)}/comments`;
}

function adminCommentsPath(postId: number): string {
   return `/admin/community/blog/${postId}/comments`;
}

export async function getBlogCommentThreads(
   slug: string,
   page: number,
   size: number,
   signal: AbortSignal,
): Promise<PageResponse<DiscussionCommentThread>> {
   const axiosResponse: AxiosResponse<ApiResponse<PageResponse<DiscussionCommentThread>>> = await axiosInstance.get(
      blogCommentsPath(slug),
      { params: { page, size }, signal },
   );
   return axiosResponse.data.data;
}

export async function addBlogComment(slug: string, discussionCommentRequest: DiscussionCommentRequest): Promise<void> {
   await axiosInstance.post<ApiResponse<number>>(blogCommentsPath(slug), discussionCommentRequest);
}

export async function getAdminBlogComments(
   postId: number,
   status: BlogCommentStatus | undefined,
   page: number,
   size: number,
   signal: AbortSignal,
): Promise<PageResponse<AdminBlogComment>> {
   const axiosResponse: AxiosResponse<ApiResponse<PageResponse<AdminBlogComment>>> = await axiosInstance.get(
      adminCommentsPath(postId),
      { params: { status, page, size }, signal },
   );
   return axiosResponse.data.data;
}

export async function changeBlogCommentStatus(
   postId: number,
   commentId: number,
   blogCommentStatusRequest: BlogCommentStatusRequest,
): Promise<void> {
   await axiosInstance.put<ApiResponse<void>>(
      `${adminCommentsPath(postId)}/${commentId}/status`,
      blogCommentStatusRequest,
   );
}
