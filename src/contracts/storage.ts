import type { VocabFilterQuery } from './core';
import type {
  BackupBundle,
  DailyProgress,
  Deck,
  MistakeRecord,
  NmtAttempt,
  ReviewLog,
  StudyMode,
  StudySession,
  UserSettings,
  VocabEntry,
} from './models';

export interface BulkUpsertResult {
  insertedCount: number;
  updatedCount: number;
}

export interface DailyProgressDelta {
  reviewedCount?: number;
  newLearnedCount?: number;
  correctCount?: number;
  studySeconds?: number;
}

export interface IVocabularyStorage {
  initialize(): Promise<void>;

  // Decks
  listDecks(): Promise<Deck[]>;
  getDeck(id: string): Promise<Deck | null>;
  saveDeck(deck: Deck): Promise<void>;
  deleteDeck(id: string, deleteEntries?: boolean): Promise<void>;

  // Entries
  countEntries(query?: VocabFilterQuery): Promise<number>;
  listEntries(query?: VocabFilterQuery): Promise<VocabEntry[]>;
  getEntry(id: string): Promise<VocabEntry | null>;
  getEntriesByIds(ids: string[]): Promise<VocabEntry[]>;
  saveEntry(entry: VocabEntry): Promise<void>;
  bulkUpsertEntries(
    entries: VocabEntry[],
    onProgress?: (processed: number, total: number) => void
  ): Promise<BulkUpsertResult>;
  deleteEntry(id: string): Promise<void>;
  listDueEntries(nowIso: string, deckId?: string, limit?: number): Promise<VocabEntry[]>;

  // Logs & Sessions
  addReviewLog(log: ReviewLog): Promise<void>;
  listReviewLogs(limit?: number): Promise<ReviewLog[]>;
  saveStudySession(session: StudySession): Promise<void>;
  listStudySessions(limit?: number): Promise<StudySession[]>;

  // Mistakes
  recordMistake(
    entryId: string,
    deckId: string,
    mode: StudyMode,
    wrongAnswer: string | undefined,
    nowIso: string
  ): Promise<MistakeRecord>;
  resolveMistake(entryId: string, nowIso: string): Promise<void>;
  listMistakes(onlyUnresolved?: boolean): Promise<MistakeRecord[]>;

  // NMT
  saveNmtAttempt(attempt: NmtAttempt): Promise<void>;
  listNmtAttempts(limit?: number): Promise<NmtAttempt[]>;

  // Daily progress
  getDailyProgress(date: string): Promise<DailyProgress | null>;
  incrementDailyProgress(date: string, delta: DailyProgressDelta): Promise<DailyProgress>;
  listDailyProgress(fromDate?: string, toDate?: string): Promise<DailyProgress[]>;

  // Settings
  getSettings(): Promise<UserSettings>;
  saveSettings(settings: UserSettings): Promise<void>;

  // Backup / Wipe
  exportBackupBundle(nowIso?: string): Promise<BackupBundle>;
  restoreBackupBundle(bundle: BackupBundle, mode: 'replace' | 'merge'): Promise<void>;
  clearAllData(): Promise<void>;
}
