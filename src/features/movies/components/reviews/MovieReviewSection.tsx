import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ArrowUpRight, MessagesSquare, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Link, useLocation, type Location } from 'react-router-dom';
import { getMovieReviews, getMovieReviewSummary } from '@/api/community/movieReviewApi';
import MovieReviewCard from '@/components/common/MovieReviewCard';
import MovieReviewComposer from '@/components/common/MovieReviewComposer';
import Pagination from '@/components/common/Pagination';
import ReviewSortTabs from '@/components/common/ReviewSortTabs';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import { getErrorMessage } from '@/lib/common/apiError';
import { MOVIE_REVIEWS_SECTION_ID } from '@/lib/community/movieReviewPath';
import { movieReviewPageKey, movieReviewSummaryKey } from '@/lib/community/movieReviewQueryKeys';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PageResponse } from '@/types/common/api';
import type { MovieReviewResponse, MovieReviewSummaryResponse, ReviewSort } from '@/types/community/movieReview';
import MovieReviewSummaryPanel from './MovieReviewSummaryPanel';

interface MovieReviewSectionProps {
   movieId: number;
}

const PAGE_SIZE: number = 10;
const REVIEWS_HASH: string = `#${MOVIE_REVIEWS_SECTION_ID}`;

export default function MovieReviewSection({ movieId }: MovieReviewSectionProps): ReactElement {
   const viewerId: number | null = useAuthStore((authState) => authState.user?.id ?? null);
   const isAuthLoading: boolean = useAuthStore((authState) => authState.isLoading);
   const location: Location = useLocation();
   const sectionRef = useRef<HTMLElement>(null);
   const reviewListRef = useRef<HTMLDivElement>(null);
   const [page, setPage] = useState<number>(0);
   const [reviewSort, setReviewSort] = useState<ReviewSort>('NEWEST');
   const [ratingFilter, setRatingFilter] = useState<number | null>(null);

   const reviewsQuery: UseQueryResult<PageResponse<MovieReviewResponse>> = useQuery({
      queryKey: movieReviewPageKey(movieId, viewerId, reviewSort, ratingFilter, page),
      queryFn: ({ signal }) => getMovieReviews(movieId, reviewSort, ratingFilter, page, PAGE_SIZE, signal),
      enabled: !isAuthLoading,
      placeholderData: keepPreviousData,
   });
   const summaryQuery: UseQueryResult<MovieReviewSummaryResponse> = useQuery({
      queryKey: movieReviewSummaryKey(movieId),
      queryFn: ({ signal }) => getMovieReviewSummary(movieId, signal),
   });
   const reviewsPage: PageResponse<MovieReviewResponse> | undefined = reviewsQuery.data;
   const reviewCount: number = summaryQuery.data?.reviewCount ?? 0;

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

   function changePage(nextPage: number): void {
      setPage(nextPage);
      reviewListRef.current?.scrollIntoView({ block: 'start' });
   }

   function changeSort(nextReviewSort: ReviewSort): void {
      setReviewSort(nextReviewSort);
      setPage(0);
   }

   function changeRatingFilter(nextRating: number | null): void {
      setRatingFilter(nextRating);
      setPage(0);
   }

   function showNewestAfterSave(isNew: boolean): void {
      if (isNew) {
         setReviewSort('NEWEST');
         setRatingFilter(null);
         setPage(0);
      }
   }

   return (
      <section
         id={MOVIE_REVIEWS_SECTION_ID}
         ref={sectionRef}
         tabIndex={-1}
         aria-labelledby="movie-reviews-heading"
         className="mt-10 scroll-mt-28 space-y-5 border-t border-ink-200 pt-8 outline-none"
      >
         <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="movie-reviews-heading" className="flex items-center gap-2 text-2xl font-extrabold text-ink-900">
               Đánh giá và bình luận
               {reviewCount > 0 && (
                  <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-sm font-bold text-brand-800">
                     {reviewCount.toLocaleString('vi-VN')}
                  </span>
               )}
            </h2>
            <Link
               to="/community"
               className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
            >
               Xem trên Cộng đồng <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
         </div>

         {summaryQuery.isError ? (
            <Alert variant="error">{getErrorMessage(summaryQuery.error)}</Alert>
         ) : (
            <MovieReviewSummaryPanel
               movieReviewSummaryResponse={summaryQuery.data}
               isLoading={summaryQuery.isPending}
               selectedRating={ratingFilter}
               onSelectRating={changeRatingFilter}
            />
         )}

         <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 via-white to-white p-4 shadow-card sm:p-5">
            <MovieReviewComposer movieId={movieId} loginHash={REVIEWS_HASH} onSaved={showNewestAfterSave} />
         </div>

         <div ref={reviewListRef} className="scroll-mt-28 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
               <h3 className="text-lg font-bold text-ink-900">Nhận xét của khán giả</h3>
               <ReviewSortTabs value={reviewSort} onChange={changeSort} />
            </div>
            {ratingFilter !== null && (
               <button
                  type="button"
                  onClick={() => changeRatingFilter(null)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
               >
                  Đang xem nhận xét {ratingFilter} điểm
                  <X className="size-4" aria-label="Bỏ lọc" />
               </button>
            )}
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
            {reviewsPage?.totalElements === 0 && (
               <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-ink-200 bg-white px-4 py-10 text-center">
                  <MessagesSquare className="size-7 text-brand-600" aria-hidden="true" />
                  <p className="font-semibold text-ink-800">
                     {ratingFilter === null
                        ? 'Phim này chưa có nhận xét nào.'
                        : `Chưa có nhận xét ${ratingFilter} điểm.`}
                  </p>
                  {ratingFilter !== null && (
                     <Button variant="secondary" size="sm" onClick={() => changeRatingFilter(null)}>
                        Xem tất cả nhận xét
                     </Button>
                  )}
               </div>
            )}
            {reviewsPage && reviewsPage.content.length > 0 && (
               <>
                  <ul className={reviewsQuery.isPlaceholderData ? 'space-y-3 opacity-60' : 'space-y-3'}>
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
         </div>
      </section>
   );
}
