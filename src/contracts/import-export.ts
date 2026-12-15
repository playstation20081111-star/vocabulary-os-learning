import type { EntryKind, NmtTopic } from './models';
import type { IVocabularyStorage } from './storage';

export type ImportFormat = 'txt' | 'csv' | 'json' | 'xlsx';
export type ExportFormat = 'json_backup' | 'csv' | 'xlsx' | 'txt';
export type DuplicateStrategy = 'skip' | 'update' | 'duplicate';

export type VocabColumnField =
  | 'english'
  | 'translationRu'
  | 'translationUk'
  | 'ipaUk'
  | 'ipaUs'
  | 'ipaGeneral'
  | 'partOfSpeech'
  | 'kind'
  | 'exampleEnglish'
  | 'exampleRu'
  | 'exampleUk'
  | 'synonyms'
  | 'antonyms'
  | 'collocations'
  | 'tags'
  | 'cefr'
  | 'nmtTopic'
  | 'notes'
  | 'ignore';

export type ColumnMapping = Record<string, VocabColumnField>;

export interface ImportPreviewResult {
  format: ImportFormat;
  totalRows: number;
  headers: string[];
  sampleRows: Array<Record<string, string>>;
  suggestedMapping: ColumnMapping;
  sheetNames?: string[];
  selectedSheet?: string;
  isBackupBundle?: boolean;
}

export interface ImportProgress {
  processedRows: number;
  totalRows: number;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
}

export type ImportIssueCode =
  | 'missing_english'
  | 'missing_translation'
  | 'invalid_json'
  | 'invalid_schema'
  | 'empty_row'
  | 'parse_error';

export interface ImportIssue {
  rowNumber: number;
  field?: string;
  code: ImportIssueCode;
  rawValue?: string;
  message: string;
}

export interface ImportExecutionRequest {
  source: File | ArrayBuffer | string;
  fileName: string;
  format?: ImportFormat;
  deckId: string;
  newDeckTitle?: string;
  defaultKind?: EntryKind;
  defaultNmtTopic?: NmtTopic;
  sheetName?: string;
  delimiter?: string;
  columnMapping?: ColumnMapping;
  duplicateStrategy: DuplicateStrategy;
  backupRestoreMode?: 'replace' | 'merge';
}

export interface ImportExecutionResult {
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  issues: ImportIssue[];
  deckId: string;
  durationMs: number;
  restoredBackup?: boolean;
}

export interface ExportRequest {
  format: ExportFormat;
  deckId?: string;
  nowIso?: string;
}

export interface ExportResult {
  blob: Blob;
  fileName: string;
  count: number;
}

export interface IImportExportService {
  detectFormat(fileName: string, mimeType?: string): ImportFormat | null;
  previewFile(
    source: File | ArrayBuffer | string,
    fileName: string,
    options?: { sheetName?: string; delimiter?: string }
  ): Promise<ImportPreviewResult>;
  importEntries(
    request: ImportExecutionRequest,
    storage: IVocabularyStorage,
    onProgress?: (progress: ImportProgress) => void
  ): Promise<ImportExecutionResult>;
  exportVocabulary(
    storage: IVocabularyStorage,
    request: ExportRequest
  ): Promise<ExportResult>;
}
