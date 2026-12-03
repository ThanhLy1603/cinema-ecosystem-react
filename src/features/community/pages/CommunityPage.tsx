import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { ArrowUpRight, Clapperboard, MessagesSquare } from 'lucide-react';
import { useRef, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getRecentMovieReviews } from '@/api/community/movieReviewApi';
import { MovieReviewMeta } from '@/components/common/MovieReviewMeta';
import Pagination from '@/components/common/Pagination';
import Alert from '@/components/ui/Alert';
import Button from '@/components/ui/Button';
import LinkButton from '@/components/ui/LinkButton';
import { getErrorMessage } from '@/lib/common/apiError';
import { getMovieReviewsPath } from '@/lib/community/movieReviewPath';
import { recentMovieReviewsKey } from '@/lib/community/movieReviewQueryKeys';
import type { PageResponse } from '@/types/common/api';
import type { RecentMovieReviewResponse } from '@/types/community/movieReview';
import CommunityHeader from '../components/CommunityHeader';

const PAGE_SIZE: number = 12;

interface RecentReviewProps {
   recentMovieReviewResponse: RecentMovieReviewResponse;
}

function RecentReview({ recentMovieReviewResponse }: RecentReviewProps): ReactElement {
   const { review, movieTitle, movieSlug, moviePosterUrl } = recentMovieReviewResponse;
   const movieReviewsPath: string = getMovieReviewsPath(movieSlug);

   return (
      <article>
         <Link
            to={movieReviewsPath}
            aria-label={`Xem đánh giá phim ${movieTitle}`}
            className="group grid grid-cols-[3.75rem_minmax(0,1fr)] items-start gap-4 rounded-2xl border border-ink-200 bg-white p-4 shadow-card transition-colors hover:border-brand-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:grid-cols-[6rem_minmax(0,1fr)] sm:gap-5 sm:p-5"
         >
            <div className="overflow-hidden rounded-lg bg-ink-100">
               {moviePosterUrl ? (
                  <img src={moviePosterUrl} alt="" loading="lazy" className="aspect-[2/3] w-full object-cover" />
               ) : (
                  <span className="grid aspect-[2/3] place-items-center text-ink-500">
                     <Clapperboard className="size-6" aria-hidden="true" />
                  </span>
               )}
            </div>
            <div className="min-w-0 space-y-3">
               <h3 className="wrap-anywhere text-lg font-extrabold leading-snug text-ink-900 group-hover:text-brand-700">
                  {movieTitle}
               </h3>
               <MovieReviewMeta movieReviewResponse={review} />
               {review.content && (
                  <p className="line-clamp-3 wrap-anywhere whitespace-pre-line text-sm leading-relaxed text-ink-700">
                     {review.content}
                  </p>
               )}
               <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 group-hover:underline">
                  Xem đánh giá phim <ArrowUpRight className="size-4" aria-hidden="true" />
               </span>
            </div>
         </Link>
      </article>
   );
}

export default function CommunityPage(): ReactElement {
   const [searchParams, setSearchParams] = useSearchParams();
   const requestedPage: number = Number(searchParams.get('page') ?? 0);
   const page: number = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 0;
   const headingRef = useRef<HTMLHeadingElement>(null);
   const recentReviewsQuery: UseQueryResult<PageResponse<RecentMovieReviewResponse>> = useQuery({
      queryKey: recentMovieReviewsKey(page),
      queryFn: ({ signal }) => getRecentMovieReviews(page, PAGE_SIZE, signal),
   });
   const reviewsPage: PageResponse<RecentMovieReviewResponse> | undefined = recentReviewsQuery.data;

   function changePage(nextPage: number): void {
      setSearchParams(nextPage > 0 ? { page: String(nextPage) } : {});
      headingRef.current?.scrollIntoView({ block: 'start' });
   }

   return (
      <>
         <CommunityHeader />
         <section
            aria-labelledby="recent-reviews-heading"
            className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8 sm:px-6 sm:py-10"
         >
            <h2
               id="recent-reviews-heading"
               ref={headingRef}
               className="scroll-mt-24 text-2xl font-extrabold text-ink-900"
            >
               Đánh giá mới nhất
            </h2>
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
               <div className="flex flex-col items-center gap-3 rounded-2xl border border-ink-200 bg-white px-4 py-12 text-center">
                  <MessagesSquare className="size-7 text-brand-600" aria-hidden="true" />
                  <p className="font-semibold text-ink-800">Chưa có đánh giá phim nào.</p>
                  <LinkButton to="/movies" size="sm">
                     Khám phá phim
                  </LinkButton>
               </div>
            )}
            {reviewsPage && reviewsPage.totalElements > 0 && (
               <>
                  {reviewsPage.content.length === 0 ? (
                     <Button variant="secondary" onClick={() => changePage(0)}>
                        Về trang đầu
                     </Button>
                  ) : (
                     <ul className="space-y-4">
                        {reviewsPage.content.map((recentMovieReviewResponse) => (
                           <li key={recentMovieReviewResponse.review.id}>
                              <RecentReview recentMovieReviewResponse={recentMovieReviewResponse} />
                           </li>
                        ))}
                     </ul>
                  )}
                  {reviewsPage.totalPages > 1 && reviewsPage.content.length > 0 && (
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
      </>
   );
}
