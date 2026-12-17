export type ReviewReactionType = 'LIKE' | 'DISLIKE';

export type ReviewSort = 'NEWEST' | 'HELPFUL' | 'HIGHEST' | 'LOWEST';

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
  commentCount: number;
}

export interface RecentMovieReviewResponse {
  review: MovieReviewResponse;
  movieTitle: string;
  movieSlug: string;
  moviePosterUrl?: string | null;
}

export interface RatingCountResponse {
  rating: number;
  count: number;
}

export interface MovieReviewSummaryResponse {
  movieId: number;
  averageRating: number;
  reviewCount: number;
  verifiedCount: number;
  ratingCounts: RatingCountResponse[];
}

export interface ReviewedMovieResponse {
  movieId: number;
  title: string;
  slug: string;
  posterUrl?: string | null;
  averageRating: number;
  reviewCount: number;
}
