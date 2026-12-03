import type { AxiosResponse } from 'axios';
import axiosInstance from '@/api/axiosClient';
import type { ApiResponse, PageResponse } from '@/types/common/api';
import type {
   AdminBlogPost,
   BlogPostDetail,
   BlogPostRequest,
   BlogPostStatus,
   BlogPostStatusRequest,
   BlogPostSummary,
   BlogPostUpdateRequest,
} from '@/types/community/blogPost';

const PUBLIC_BLOG_PATH: string = '/community/blog';
const ADMIN_BLOG_PATH: string = '/admin/community/blog';

export async function getPublishedBlogPosts(
   page: number,
   size: number,
   signal: AbortSignal,
): Promise<PageResponse<BlogPostSummary>> {
   const axiosResponse: AxiosResponse<ApiResponse<PageResponse<BlogPostSummary>>> = await axiosInstance.get(
      PUBLIC_BLOG_PATH,
      { params: { page, size }, signal },
   );
   return axiosResponse.data.data;
}

export async function getPublishedBlogPost(slug: string, signal: AbortSignal): Promise<BlogPostDetail> {
   const axiosResponse: AxiosResponse<ApiResponse<BlogPostDetail>> = await axiosInstance.get(
      `${PUBLIC_BLOG_PATH}/${encodeURIComponent(slug)}`,
      { signal },
   );
   return axiosResponse.data.data;
}

export async function getAdminBlogPosts(
   status: BlogPostStatus | undefined,
   page: number,
   size: number,
   signal: AbortSignal,
): Promise<PageResponse<BlogPostSummary>> {
   const axiosResponse: AxiosResponse<ApiResponse<PageResponse<BlogPostSummary>>> = await axiosInstance.get(
      ADMIN_BLOG_PATH,
      { params: { status, page, size }, signal },
   );
   return axiosResponse.data.data;
}

export async function getAdminBlogPost(postId: number, signal: AbortSignal): Promise<AdminBlogPost> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminBlogPost>> = await axiosInstance.get(
      `${ADMIN_BLOG_PATH}/${postId}`,
      { signal },
   );
   return axiosResponse.data.data;
}

export async function createBlogDraft(blogPostRequest: BlogPostRequest): Promise<AdminBlogPost> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminBlogPost>> = await axiosInstance.post(
      ADMIN_BLOG_PATH,
      blogPostRequest,
   );
   return axiosResponse.data.data;
}

export async function updateBlogPost(
   postId: number,
   blogPostUpdateRequest: BlogPostUpdateRequest,
): Promise<AdminBlogPost> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminBlogPost>> = await axiosInstance.put(
      `${ADMIN_BLOG_PATH}/${postId}`,
      blogPostUpdateRequest,
   );
   return axiosResponse.data.data;
}

export async function changeBlogPostStatus(
   postId: number,
   blogPostStatusRequest: BlogPostStatusRequest,
): Promise<AdminBlogPost> {
   const axiosResponse: AxiosResponse<ApiResponse<AdminBlogPost>> = await axiosInstance.put(
      `${ADMIN_BLOG_PATH}/${postId}/status`,
      blogPostStatusRequest,
   );
   return axiosResponse.data.data;
}
