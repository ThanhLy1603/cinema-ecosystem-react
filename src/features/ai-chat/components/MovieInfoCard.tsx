import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import AgeRatingBadge from '@/components/common/AgeRatingBadge';
import { MOVIE_STATUS_LABELS } from '@/lib/movie/movieLabels';
import { formatDuration, formatReleaseDate } from '@/lib/movie/movieFormat';
import { getMovieBookingPath, getMovieDetailPath } from '@/lib/movie/moviePath';
import type { AiMovieCard } from '@/types/ai/aiChat';
import ChatPoster from './ChatPoster';

interface MovieInfoCardProps {
   aiMovieCard: AiMovieCard;
   onNavigate: () => void;
}

const CARD_LINK_CLASS_NAME: string =
   'inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500';

export function MovieInfoCard({ aiMovieCard, onNavigate }: MovieInfoCardProps): ReactElement {
   const { movie } = aiMovieCard;
   const canBook: boolean = movie.status === 'NOW_SHOWING';

   return (
      <section className="flex w-full gap-2.5 rounded-xl bg-white p-3 ring-1 ring-ink-200">
         <ChatPoster posterUrl={movie.posterUrl} title={movie.title} />
         <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-sm font-bold leading-snug text-ink-900">{movie.title}</h3>
            {movie.originalTitle && <p className="truncate text-xs text-ink-500">{movie.originalTitle}</p>}
            <AgeRatingBadge ageRating={movie.rated} />
            <p className="text-xs text-ink-600">
               {MOVIE_STATUS_LABELS[movie.status]} · {formatDuration(movie.durationMinutes)} · Khởi chiếu{' '}
               {formatReleaseDate(movie.releaseDate)}
            </p>
            {movie.genres.length > 0 && (
               <p className="truncate text-xs text-ink-500">{movie.genres.map((genre) => genre.name).join(', ')}</p>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
               <Link
                  to={getMovieDetailPath(movie.slug)}
                  onClick={onNavigate}
                  className={`${CARD_LINK_CLASS_NAME} bg-white text-brand-700 ring-1 ring-brand-200 hover:bg-brand-50`}
               >
                  Xem chi tiết
               </Link>
               {canBook && (
                  <Link
                     to={getMovieBookingPath(movie.slug)}
                     onClick={onNavigate}
                     className={`${CARD_LINK_CLASS_NAME} bg-brand-600 text-white hover:bg-brand-700`}
                  >
                     Đặt vé
                  </Link>
               )}
            </div>
         </div>
      </section>
   );
}

export default MovieInfoCard;
