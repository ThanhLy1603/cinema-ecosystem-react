import { useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { ArrowUpRight, Star } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getMovieReviews, getOwnMovieReview } from '@/api/community/movieReviewApi';
import { MovieReviewMeta } from '@/components/common/MovieReviewMeta';
import Pagination from '@/components/common/Pagination';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import LinkButton from '@/components/ui/LinkButton';
import { getErrorMessage } from '@/lib/common/apiError';
import { MOVIE_REVIEWS_SECTION_ID } from '@/lib/community/movieReviewPath';
import {
   movieReviewPageKey,
   movieReviewPagesKey,
   ownMovieReviewKey,
   RECENT_MOVIE_REVIEWS_KEY,
} from '@/lib/community/movieReviewQueryKeys';
import { PUBLIC_MOVIE_RATINGS_KEY } from '@/lib/movie/movieQueryKeys';
import { useMovieRatings } from '@/lib/movie/useMovieRatings';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PageResponse } from '@/types/common/api';
import type { MovieReviewResponse } from '@/types/community/movieReview';
import type { MovieRatingSummary } from '@/types/movie/movie';
import MovieReviewCard from './MovieReviewCard';
import MovieReviewDiscussion from './MovieReviewDiscussion';
import MovieReviewForm from './MovieReviewForm';

interface MovieReviewSectionProps {
   movieId: number;
}

const PAGE_SIZE: number = 10;
const REVIEWS_HASH: string = `#${MOVIE_REVIEWS_SECTION_ID}`;

export default function MovieReviewSection({ movieId }: MovieReviewSectionProps): ReactElement {
   const viewerId: number | null = useAuthStore((authState) => authState.user?.id ?? null);
   const isAuthLoading: boolean = useAuthStore((authState) => authState.isLoading);
   const location = useLocation();
   const queryClient: QueryClient = useQueryClient();
   const sectionRef = useRef<HTMLElement>(null);
   const reviewListRef = useRef<HTMLHeadingElement>(null);
   const [page, setPage] = useState<number>(0);
   const [editingViewerId, setEditingViewerId] = useState<number | null>(null);
   const [notice, setNotice] = useState<{ viewerId: number | null; message: string } | null>(null);
   const isEditing: boolean = viewerId !== null && editingViewerId === viewerId;

   const reviewsQuery: UseQueryResult<PageResponse<MovieReviewResponse>> = useQuery({
      queryKey: movieReviewPageKey(movieId, viewerId, page),
      queryFn: ({ signal }) => getMovieReviews(movieId, page, PAGE_SIZE, signal),
      enabled: !isAuthLoading,
   });
   const ownReviewKey = ownMovieReviewKey(movieId, viewerId);
   const ownReviewQuery: UseQueryResult<MovieReviewResponse | null> = useQuery({
      queryKey: ownReviewKey,
      queryFn: ({ signal }) => getOwnMovieReview(movieId, signal),
      enabled: viewerId !== null && !isAuthLoading,
   });
   const ratingSummary: MovieRatingSummary | undefined = useMovieRatings([movieId]).get(movieId);
   const reviewsPage: PageResponse<MovieReviewResponse> | undefined = reviewsQuery.data;
   const ownReview: MovieReviewResponse | null | undefined = ownReviewQuery.data;

   useEffect((): (() => void) | undefined => {
      if (location.hash !== REVIEWS_HASH) {
         return;
      }
      const frameId: number = window.requestAnimationFrame((): void => {
         sectionRef.current?.focus({ preventScroll: true });
         sectionRef.current?.scrollIntoView({ block: 'start' });
      });
      return () => window.cancelAnimationFrame(frameId);
   }, [location.hash, location.key]);

   async function handleSaved(movieReviewResponse: MovieReviewResponse, isNew: boolean): Promise<void> {
      await queryClient.cancelQueries({ queryKey: ownReviewKey });
      queryClient.setQueryData(ownReviewKey, movieReviewResponse);
      if (isNew) {
         setPage(0);
      }
      setEditingViewerId(null);
      setNotice({ viewerId, message: isNew ? 'Đã gửi đánh giá.' : 'Đã cập nhật đánh giá.' });
      await Promise.all([
         queryClient.invalidateQueries({ queryKey: movieReviewPagesKey(movieId) }),
         queryClient.invalidateQueries({ queryKey: RECENT_MOVIE_REVIEWS_KEY }),
         queryClient.invalidateQueries({ queryKey: PUBLIC_MOVIE_RATINGS_KEY }),
      ]);
   }

   function loadExistingReview(): void {
      setNotice({ viewerId, message: 'Bạn đã đánh giá phim này. Bạn có thể sửa đánh giá đã gửi.' });
      void queryClient.invalidateQueries({ queryKey: ownReviewKey });
      void queryClient.invalidateQueries({ queryKey: movieReviewPagesKey(movieId) });
   }

   function changePage(nextPage: number): void {
      setPage(nextPage);
      reviewListRef.current?.scrollIntoView({ block: 'start' });
   }

   return (
      <section
         id={MOVIE_REVIEWS_SECTION_ID}
         ref={sectionRef}
         tabIndex={-1}
         aria-labelledby="movie-reviews-heading"
         className="mt-10 scroll-mt-28 space-y-5 border-t border-ink-200 pt-6 outline-none"
      >
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
               <h2 id="movie-reviews-heading" className="text-2xl font-extrabold text-ink-900">
                  Đánh giá phim
               </h2>
               {ratingSummary && ratingSummary.reviewCount > 0 && (
                  <p className="flex flex-wrap items-center gap-1.5 text-sm text-ink-700" aria-live="polite">
                     <Star className="size-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                     <strong className="text-ink-900">
                        {ratingSummary.averageRating.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}/10
                     </strong>
                     <span>· {ratingSummary.reviewCount.toLocaleString('vi-VN')} lượt đánh giá</span>
                  </p>
               )}
            </div>
            <Link
               to="/community"
               className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
            >
               Về Cộng đồng <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
         </div>

         <div className="space-y-3 rounded-xl border border-ink-200 bg-ink-50/80 p-4 sm:p-5">
            {isAuthLoading && (
               <p role="status" className="text-sm text-ink-600">
                  Đang kiểm tra phiên đăng nhập…
               </p>
            )}
            {!isAuthLoading && viewerId === null && (
               <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-ink-800">
                     Đăng nhập để viết, trả lời hoặc bày tỏ cảm xúc với đánh giá.
                  </p>
                  <LinkButton
                     to="/login"
                     state={{ from: { pathname: location.pathname, search: location.search, hash: REVIEWS_HASH } }}
                     size="sm"
                  >
                     Đăng nhập
                  </LinkButton>
               </div>
            )}
            {!isAuthLoading && viewerId !== null && ownReviewQuery.isPending && (
               <p role="status" className="text-sm text-ink-600">
                  Đang tải đánh giá của bạn…
               </p>
            )}
            {!isAuthLoading && viewerId !== null && ownReviewQuery.isError && (
               <div className="space-y-2">
                  <Alert variant="error">{getErrorMessage(ownReviewQuery.error)}</Alert>
                  <Button variant="secondary" size="sm" onClick={() => void ownReviewQuery.refetch()}>
                     Tải lại
                  </Button>
               </div>
            )}
            {!isAuthLoading && viewerId !== null && ownReview !== undefined && (
               <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                     <h3 className="font-bold text-ink-900">{ownReview ? 'Đánh giá của bạn' : 'Viết đánh giá'}</h3>
                     {ownReview && !isEditing && (
                        <Button variant="secondary" size="sm" onClick={() => setEditingViewerId(viewerId)}>
                           Sửa đánh giá
                        </Button>
                     )}
                  </div>
                  {ownReview && !isEditing ? (
                     <>
                        <MovieReviewMeta movieReviewResponse={ownReview} />
                        {ownReview.content && (
                           <p className="wrap-anywhere whitespace-pre-line text-sm text-ink-800">{ownReview.content}</p>
                        )}
                        <MovieReviewDiscussion
                           key={`${viewerId}:${ownReview.id}`}
                           movieReviewResponse={ownReview}
                           viewerId={viewerId}
                           isOwnSummary
                        />
                     </>
                  ) : (
                     <MovieReviewForm
                        key={`${viewerId}:${ownReview?.id ?? 'new'}`}
                        movieId={movieId}
                        ownReview={ownReview}
                        onSaved={handleSaved}
                        onConflict={loadExistingReview}
                        onCancel={() => setEditingViewerId(null)}
                     />
                  )}
               </>
            )}
            {notice && notice.viewerId === viewerId && (
               <p role="status" className="text-sm font-medium text-emerald-700">
                  {notice.message}
               </p>
            )}
         </div>

         <h3 ref={reviewListRef} className="scroll-mt-28 text-lg font-bold text-ink-900">
            Nhận xét của khán giả
         </h3>
         {reviewsQuery.isPending && (
            <p role="status" className="text-sm text-ink-600">
               Đang tải nhận xét…
            </p>
         )}
         {reviewsQuery.isError && (
            <div className="space-y-2">
               <Alert variant="error">{getErrorMessage(reviewsQuery.error)}</Alert>
               <Button variant="secondary" size="sm" onClick={() => void reviewsQuery.refetch()}>
                  Tải lại nhận xét
               </Button>
            </div>
         )}
         {reviewsPage?.totalElements === 0 && <p className="text-sm text-ink-600">Phim này chưa có đánh giá.</p>}
         {reviewsPage && reviewsPage.content.length > 0 && (
            <>
               <ul className="space-y-3">
                  {reviewsPage.content.map((movieReviewResponse) => (
                     <li key={`${viewerId}:${movieReviewResponse.id}`}>
                        <MovieReviewCard movieReviewResponse={movieReviewResponse} viewerId={viewerId} />
                     </li>
                  ))}
               </ul>
               {reviewsPage.totalPages > 1 && (
                  <Pagination
                     page={reviewsPage.page}
                     totalPages={reviewsPage.totalPages}
                     totalElements={reviewsPage.totalElements}
                     onPageChange={changePage}
                  />
               )}
            </>
         )}
      </section>
   );
}
