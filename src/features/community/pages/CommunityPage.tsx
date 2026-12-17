import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { MessagesSquare, X } from 'lucide-react';
import { useRef, useState, type ReactElement } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getRecentMovieReviews, getTopReviewedMovies } from '@/api/community/movieReviewApi';
import { searchPublicMovies } from '@/api/movie/movieApi';
import MovieReviewCard from '@/components/common/MovieReviewCard';
import Pagination from '@/components/common/Pagination';
import ReviewSortTabs from '@/components/common/ReviewSortTabs';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import SelectField, { type SelectOption } from '@/components/ui/SelectField';
import { getErrorMessage } from '@/lib/common/apiError';
import { recentMovieReviewsKey, topReviewedMoviesKey } from '@/lib/community/movieReviewQueryKeys';
import { parseReviewSort } from '@/lib/community/reviewLabels';
import { publicMovieListKey } from '@/lib/movie/movieQueryKeys';
import { useAuthStore } from '@/stores/useAuthStore';
import type { PageResponse } from '@/types/common/api';
import type { RecentMovieReviewResponse, ReviewedMovieResponse, ReviewSort } from '@/types/community/movieReview';
import type { Movie, MovieSearchParams } from '@/types/movie/movie';
import CommunityHeader from '../components/CommunityHeader';
import FeedMovieHeader from '../components/FeedMovieHeader';
import TopReviewedMovies from '../components/TopReviewedMovies';
import WriteReviewCard from '../components/WriteReviewCard';
import WriteReviewModal from '../components/WriteReviewModal';
import { toReviewMovieOption, type ReviewMovieOption } from '../utils/reviewMovieOption';

const PAGE_SIZE: number = 10;
const TOP_MOVIE_LIMIT: number = 5;
const REVIEWABLE_MOVIE_PARAMS: MovieSearchParams = { page: 0, size: 100 };

function parsePositiveInteger(value: string | null): number | null {
   const parsedNumber: number = Number(value);
   return value !== null && Number.isSafeInteger(parsedNumber) && parsedNumber > 0 ? parsedNumber : null;
}

export default function CommunityPage(): ReactElement {
   const [searchParams, setSearchParams] = useSearchParams();
   const viewerId: number | null = useAuthStore((authState) => authState.user?.id ?? null);
   const isAuthLoading: boolean = useAuthStore((authState) => authState.isLoading);
   const headingRef = useRef<HTMLHeadingElement>(null);
   const [reviewingMovieOption, setReviewingMovieOption] = useState<ReviewMovieOption | null>(null);
   const page: number = parsePositiveInteger(searchParams.get('page')) ?? 0;
   const movieId: number | null = parsePositiveInteger(searchParams.get('movie'));
   const reviewSort: ReviewSort = parseReviewSort(searchParams.get('sort'));

   const recentReviewsQuery: UseQueryResult<PageResponse<RecentMovieReviewResponse>> = useQuery({
      queryKey: recentMovieReviewsKey(viewerId, movieId, reviewSort, page),
      queryFn: ({ signal }) => getRecentMovieReviews(movieId, reviewSort, page, PAGE_SIZE, signal),
      enabled: !isAuthLoading,
      placeholderData: keepPreviousData,
   });
   const topMoviesQuery: UseQueryResult<ReviewedMovieResponse[]> = useQuery({
      queryKey: topReviewedMoviesKey(TOP_MOVIE_LIMIT),
      queryFn: ({ signal }) => getTopReviewedMovies(TOP_MOVIE_LIMIT, signal),
   });
   const moviesQuery: UseQueryResult<PageResponse<Movie>> = useQuery({
      queryKey: publicMovieListKey(REVIEWABLE_MOVIE_PARAMS),
      queryFn: () => searchPublicMovies(REVIEWABLE_MOVIE_PARAMS),
   });
   const reviewsPage: PageResponse<RecentMovieReviewResponse> | undefined = recentReviewsQuery.data;
   const reviewMovieOptions: ReviewMovieOption[] = (moviesQuery.data?.content ?? []).map(toReviewMovieOption);
   const movieFilterOptions: SelectOption[] = [
      { value: '', label: 'Tất cả phim' },
      ...reviewMovieOptions.map((reviewMovieOption) => ({
         value: String(reviewMovieOption.movieId),
         label: reviewMovieOption.title,
      })),
   ];
   const filteredMovieTitle: string | undefined = reviewMovieOptions.find(
      (reviewMovieOption) => reviewMovieOption.movieId === movieId,
   )?.title;

   function updateSearchParams(nextMovieId: number | null, nextReviewSort: ReviewSort, nextPage: number): void {
      const nextSearchParams: Record<string, string> = {};
      if (nextMovieId !== null) {
         nextSearchParams.movie = String(nextMovieId);
      }
      if (nextReviewSort !== 'NEWEST') {
         nextSearchParams.sort = nextReviewSort;
      }
      if (nextPage > 0) {
         nextSearchParams.page = String(nextPage);
      }
      setSearchParams(nextSearchParams);
   }

   function changePage(nextPage: number): void {
      updateSearchParams(movieId, reviewSort, nextPage);
      headingRef.current?.scrollIntoView({ block: 'start' });
   }

   function changeMovieFilter(nextMovieId: number | null): void {
      updateSearchParams(nextMovieId, reviewSort, 0);
      headingRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
   }

   return (
      <>
         <CommunityHeader />
         <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:px-12">
            <div className="lg:col-start-2 lg:row-start-1">
               <WriteReviewCard
                  reviewMovieOptions={reviewMovieOptions}
                  isLoading={moviesQuery.isPending}
                  onWrite={setReviewingMovieOption}
               />
            </div>
            <section
               aria-labelledby="recent-reviews-heading"
               className="min-w-0 space-y-5 lg:col-start-1 lg:row-span-2 lg:row-start-1"
            >
               <div className="space-y-1">
                  <h2
                     id="recent-reviews-heading"
                     ref={headingRef}
                     className="flex scroll-mt-24 items-center gap-2 text-2xl font-extrabold text-ink-900"
                  >
                     Đánh giá từ khán giả
                     {reviewsPage && reviewsPage.totalElements > 0 && (
                        <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-sm font-bold text-brand-800">
                           {reviewsPage.totalElements.toLocaleString('vi-VN')}
                        </span>
                     )}
                  </h2>
                  <p className="text-sm text-ink-600">
                     Thích, phản hồi ngay tại đây hoặc mở trang phim để xem toàn bộ thảo luận.
                  </p>
               </div>

               <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-ink-200 bg-white p-3 shadow-card">
                  <ReviewSortTabs
                     value={reviewSort}
                     onChange={(nextReviewSort) => updateSearchParams(movieId, nextReviewSort, 0)}
                  />
                  <div className="w-full sm:w-64">
                     <SelectField
                        id="community-movie-filter"
                        label="Lọc theo phim"
                        hideLabel
                        value={movieId === null ? '' : String(movieId)}
                        onChange={(nextValue) => changeMovieFilter(parsePositiveInteger(nextValue))}
                        options={movieFilterOptions}
                        placeholder="Tất cả phim"
                     />
                  </div>
               </div>

               {movieId !== null && (
                  <button
                     type="button"
                     onClick={() => changeMovieFilter(null)}
                     className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-800 ring-1 ring-brand-200 hover:bg-brand-100"
                  >
                     Đang xem: {filteredMovieTitle ?? 'một phim'}
                     <X className="size-4" aria-label="Bỏ lọc phim" />
                  </button>
               )}

               {recentReviewsQuery.isPending && (
                  <p role="status" className="text-sm text-ink-600">
                     Đang tải đánh giá…
                  </p>
               )}
               {recentReviewsQuery.isError && (
                  <div className="space-y-3">
                     <Alert variant="error">{getErrorMessage(recentReviewsQuery.error)}</Alert>
                     <Button variant="secondary" size="sm" onClick={() => void recentReviewsQuery.refetch()}>
                        Thử lại
                     </Button>
                  </div>
               )}
               {reviewsPage?.totalElements === 0 && (
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink-200 bg-white px-4 py-12 text-center">
                     <MessagesSquare className="size-8 text-brand-600" aria-hidden="true" />
                     <p className="font-semibold text-ink-800">
                        {movieId === null ? 'Chưa có đánh giá phim nào.' : 'Phim này chưa có đánh giá nào.'}
                     </p>
                     <p className="text-sm text-ink-600">Hãy là người đầu tiên chia sẻ cảm nhận.</p>
                  </div>
               )}
               {reviewsPage && reviewsPage.totalElements > 0 && reviewsPage.content.length === 0 && (
                  <Button variant="secondary" onClick={() => changePage(0)}>
                     Về trang đầu
                  </Button>
               )}
               {reviewsPage && reviewsPage.content.length > 0 && (
                  <>
                     <ul className={recentReviewsQuery.isPlaceholderData ? 'space-y-4 opacity-60' : 'space-y-4'}>
                        {reviewsPage.content.map((recentMovieReviewResponse) => (
                           <li key={`${viewerId}:${recentMovieReviewResponse.review.id}`}>
                              <MovieReviewCard
                                 movieReviewResponse={recentMovieReviewResponse.review}
                                 viewerId={viewerId}
                                 header={
                                    <FeedMovieHeader
                                       recentMovieReviewResponse={recentMovieReviewResponse}
                                       onFilterMovie={changeMovieFilter}
                                    />
                                 }
                              />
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

            <aside className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-2 lg:self-start">
               <TopReviewedMovies
                  reviewedMovies={topMoviesQuery.data ?? []}
                  isLoading={topMoviesQuery.isPending}
                  selectedMovieId={movieId}
                  onSelectMovie={changeMovieFilter}
               />
            </aside>
         </div>
         {reviewingMovieOption && (
            <WriteReviewModal reviewMovieOption={reviewingMovieOption} onClose={() => setReviewingMovieOption(null)} />
         )}
      </>
   );
}
