export type ReviewReactionType = 'LIKE' | 'DISLIKE';

export interface MovieReviewRequest {
  rating: number;
  content: string;
}

export interface ReviewReactionRequest {
  reactionType: ReviewReactionType;
}

export interface ReviewReactionResponse {
  likeCount: number;
  dislikeCount: number;
  viewerReaction?: ReviewReactionType | null;
}

export interface MovieReviewResponse {
  id: number;
  movieId: number;
  authorName?: string | null;
  rating: number;
  content?: string | null;
  verifiedBuyer: boolean;
  ownReview: boolean;
  createdAt?: string | null;
  reactions: ReviewReactionResponse;
}

export interface RecentMovieReviewResponse {
  review: MovieReviewResponse;
  movieTitle: string;
  movieSlug: string;
  moviePosterUrl?: string | null;
}
