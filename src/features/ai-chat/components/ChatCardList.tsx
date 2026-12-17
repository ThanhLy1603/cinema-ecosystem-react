import type { ReactElement } from 'react';
import type { AiChatCard } from '@/types/ai/aiChat';
import MovieInfoCard from './MovieInfoCard';
import MyTicketsCard from './MyTicketsCard';
import SeatHoldProposalCard from './SeatHoldProposalCard';
import SeatSuggestionCard from './SeatSuggestionCard';
import ShowtimeListCard from './ShowtimeListCard';

interface ChatCardListProps {
   aiChatCards: AiChatCard[];
   onNavigate: () => void;
}

function renderChatCard(aiChatCard: AiChatCard, onNavigate: () => void): ReactElement {
   switch (aiChatCard.type) {
      case 'SHOWTIME_LIST':
         return <ShowtimeListCard aiShowtimeListCard={aiChatCard} onNavigate={onNavigate} />;
      case 'MOVIE':
         return <MovieInfoCard aiMovieCard={aiChatCard} onNavigate={onNavigate} />;
      case 'SEAT_SUGGESTION':
         return <SeatSuggestionCard aiSeatSuggestionCard={aiChatCard} onNavigate={onNavigate} />;
      case 'SEAT_HOLD_PROPOSAL':
         return <SeatHoldProposalCard aiSeatHoldProposalCard={aiChatCard} onNavigate={onNavigate} />;
      case 'MY_TICKETS':
         return <MyTicketsCard aiMyTicketsCard={aiChatCard} onNavigate={onNavigate} />;
   }
}

function getChatCardKey(aiChatCard: AiChatCard, cardIndex: number): string {
   switch (aiChatCard.type) {
      case 'SHOWTIME_LIST':
         return `showtimes-${aiChatCard.date}-${cardIndex}`;
      case 'MOVIE':
         return `movie-${aiChatCard.movie.id}`;
      case 'SEAT_SUGGESTION':
         return `seats-${aiChatCard.suggestion.showtimeId}-${cardIndex}`;
      case 'SEAT_HOLD_PROPOSAL':
         return `hold-${aiChatCard.proposal.showtimeId}-${aiChatCard.proposal.seats.map((suggestedSeat) => suggestedSeat.id).join('-')}`;
      case 'MY_TICKETS':
         return `my-tickets-${cardIndex}`;
   }
}

export function ChatCardList({ aiChatCards, onNavigate }: ChatCardListProps): ReactElement {
   return (
      <div className="w-full max-w-[92%] space-y-2">
         {aiChatCards.map((aiChatCard, cardIndex) => (
            <div key={getChatCardKey(aiChatCard, cardIndex)}>{renderChatCard(aiChatCard, onNavigate)}</div>
         ))}
      </div>
   );
}

export default ChatCardList;
