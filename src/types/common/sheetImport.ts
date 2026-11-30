export type ImportRowStatus = 'VALID' | 'UPDATABLE' | 'DUPLICATE' | 'ERROR' | 'CREATED' | 'UPDATED';

export interface ImportRow {
  rowNumber: number;
  rowStatus: ImportRowStatus;
  errors: string[];
}

export interface ImportReport<TImportRow extends ImportRow = ImportRow> {
  totalRows: number;
  validRows: number;
  duplicateRows: number;
  errorRows: number;
  createdRows: number;
  updatableRows?: number;
  updatedRows?: number;
  rows: TImportRow[];
}

export interface SheetImportRow extends ImportRow {
  name: string;
  detail: string;
}

export type SheetImportReport = ImportReport<SheetImportRow>;

export interface ImportActions<TImportReport extends ImportReport> {
  downloadTemplate: () => Promise<Blob>;
  previewImport: (file: File) => Promise<TImportReport>;
  importRows: (file: File, updateExisting: boolean) => Promise<TImportReport>;
  exportRows: (file: File, rowNumbers: number[]) => Promise<Blob>;
}
