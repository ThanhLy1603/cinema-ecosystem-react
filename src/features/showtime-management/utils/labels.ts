import { formatDuration } from '@/lib/movie/movieFormat';
import { AGE_RATING_DESCRIPTIONS, MOVIE_STATUS_LABELS } from '@/lib/movie/movieLabels';
import type { MovieInfo, ShowtimeConflictType } from '@/types/showtime/showtime';

export const CONFLICT_TYPE_LABELS: Record<ShowtimeConflictType, string> = {
   OVERLAP: 'Trùng giờ chiếu',
   CLEANING_TIME: 'Chưa đủ 15 phút dọn phòng',
};

export const CLEANING_MINUTES: number = 15;

export function buildMovieLabel(movieInfo: MovieInfo): string {
   const statusSuffix: string = movieInfo.status === 'COMING_SOON' ? ` · ${MOVIE_STATUS_LABELS.COMING_SOON}` : '';
   return `${movieInfo.title} · ${AGE_RATING_DESCRIPTIONS[movieInfo.rated]} · ${formatDuration(movieInfo.durationMinutes)}${statusSuffix}`;
}
