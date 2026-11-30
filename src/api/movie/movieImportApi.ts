import { createImportActions } from '@/api/sheetImportApi';
import type { ImportActions } from '@/types/common/sheetImport';
import type { MovieImportReport } from '@/types/movie/movieImport';

export const movieImportActions: ImportActions<MovieImportReport> =
   createImportActions<MovieImportReport>('/admin/movies/import');
