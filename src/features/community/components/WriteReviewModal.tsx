import { ArrowUpRight, Clapperboard } from 'lucide-react';
import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import Modal from '@/components/common/Modal';
import MovieReviewComposer from '@/components/common/MovieReviewComposer';
import { getMovieReviewsPath } from '@/lib/community/movieReviewPath';
import type { ReviewMovieOption } from '../utils/reviewMovieOption';

interface WriteReviewModalProps {
   reviewMovieOption: ReviewMovieOption;
   onClose: () => void;
}

export default function WriteReviewModal({ reviewMovieOption, onClose }: WriteReviewModalProps): ReactElement {
   const { movieId, title, slug, posterUrl } = reviewMovieOption;

   return (
      <Modal title={`Đánh giá phim ${title}`} onClose={onClose} size="xl" closeOnBackdrop>
         <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl bg-ink-50 p-3">
               <span className="block aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-md bg-ink-100">
                  {posterUrl ? (
                     <img src={posterUrl} alt="" className="size-full object-cover" />
                  ) : (
                     <Clapperboard className="m-auto mt-5 size-4 text-ink-400" aria-hidden="true" />
                  )}
               </span>
               <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-extrabold text-ink-900">{title}</p>
                  <Link
                     to={getMovieReviewsPath(slug)}
                     className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline"
                  >
                     Xem các đánh giá khác <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
               </div>
            </div>
            <MovieReviewComposer key={movieId} movieId={movieId} />
         </div>
      </Modal>
   );
}
