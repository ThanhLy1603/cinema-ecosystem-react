import type { ImportReport, ImportRow } from '@/types/common/sheetImport';
import type { AgeRating, MovieStatus } from '@/types/movie/movie';

export interface MovieImportRow extends ImportRow {
  title: string;
  slug: string;
  durationMinutes: number | null;
  releaseDate: string | null;
  rated: AgeRating | null;
  status: MovieStatus | null;
  genreNames: string[];
  castCount: number;
  newPersonNames: string[];
}

export interface MovieImportReport extends ImportReport<MovieImportRow> {
  unmatchedCastErrors: string[];
}

export type CatalogImportType = 'genres' | 'persons';
