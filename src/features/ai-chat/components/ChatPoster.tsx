import { Clapperboard } from 'lucide-react';
import type { ReactElement } from 'react';

interface ChatPosterProps {
   posterUrl: string | null;
   title: string;
}

export function ChatPoster({ posterUrl, title }: ChatPosterProps): ReactElement {
   return (
      <span className="grid h-16 w-11 shrink-0 place-items-center overflow-hidden rounded-md bg-ink-900 text-ink-500">
         {posterUrl ? (
            <img src={posterUrl} alt={`Poster phim ${title}`} loading="lazy" className="size-full object-cover" />
         ) : (
            <Clapperboard className="size-5" aria-hidden="true" />
         )}
      </span>
   );
}

export default ChatPoster;
