import Dexie, { type Table } from 'dexie';
import {
  BackupBundleSchema, DEFAULT_USER_SETTINGS, DeckSchema, DailyProgressSchema, MistakeRecordSchema,
  NmtAttemptSchema, ReviewLogSchema, StudySessionSchema, UserSettingsSchema, VocabEntrySchema,
  type DailyProgress, type Deck, type MistakeRecord, type NmtAttempt,
  type ReviewLog, type StudySession, type UserSettings, type VocabEntry,
} from '../contracts/models';
import type { IVocabularyStorage, BulkUpsertResult, DailyProgressDelta } from '../contracts/storage';
import type { VocabFilterQuery } from '../contracts/core';
import { createCoreServices } from '../core';
import {
  applyCourseSnapshot,
  clearCourseData,
  getCoursePlan,
  getLocalProfile,
  listCompletedCourseUnits,
  listCourseCheckpoints,
  listOfficialAttempts,
  mergeCourseSnapshot,
} from './course-progress';

class VocabularyDatabase extends Dexie {
  decks!: Table<Deck, string>;
  entries!: Table<VocabEntry, string>;
  reviewLogs!: Table<ReviewLog, string>;
  studySessions!: Table<StudySession, string>;
  mistakeRecords!: Table<MistakeRecord, string>;
  nmtAttempts!: Table<NmtAttempt, string>;
  dailyProgress!: Table<DailyProgress, string>;
  settings!: Table<UserSettings, string>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      decks: '&id, title, updatedAt',
      entries: '&id, deckId, kind, englishNormalized, cefr, [srs.status], [srs.dueAt], *tags, [deckId+englishNormalized]',
      reviewLogs: '&id, entryId, deckId, reviewedAt, mode, isCorrect',
      studySessions: '&id, mode, deckId, startedAt, endedAt',
      mistakeRecords: '&id, entryId, deckId, resolved, lastMistakeAt, [entryId+mode]',
      nmtAttempts: '&id, mode, startedAt, completedAt',
      dailyProgress: '&date',
      settings: '&id',
    });
  }
}

const valid = <T>(schema: { parse(value: unknown): T }, value: unknown): T => schema.parse(value);
const id = (): string => globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function createVocabularyStorage(
  databaseName = 'vocabulary-os',
  options?: { includeCourseStorage?: boolean }
): IVocabularyStorage {
  const includeCourse = options?.includeCourseStorage ?? databaseName === 'vocabulary-os';
  const db = new VocabularyDatabase(databaseName);
  const filter = createCoreServices().filter;
  async function allEntries(): Promise<VocabEntry[]> { return (await db.entries.toArray()).map(value => valid(VocabEntrySchema, value)); }
  return {
    async initialize() { await db.open(); await db.settings.get('default').then(async current => { if (!current) await db.settings.add(DEFAULT_USER_SETTINGS); else valid(UserSettingsSchema, current); }); },
    async listDecks() { return (await db.decks.toArray()).map(value => valid(DeckSchema, value)); },
    async getDeck(deckId) { const value = await db.decks.get(deckId); return value ? valid(DeckSchema, value) : null; },
    async saveDeck(deck) { await db.decks.put(valid(DeckSchema, deck)); },
    async deleteDeck(deckId, deleteEntries = true) {
      await db.transaction('rw', db.decks, db.entries, db.reviewLogs, db.mistakeRecords, async () => {
        if (deleteEntries) {
          const entryIds = await db.entries.where('deckId').equals(deckId).primaryKeys();
          await db.entries.where('deckId').equals(deckId).delete();
          await db.reviewLogs.where('deckId').equals(deckId).delete();
          await db.mistakeRecords.where('deckId').equals(deckId).delete();
          void entryIds;
        }
        await db.decks.delete(deckId);
      });
    },
    async countEntries(query?: VocabFilterQuery) { return query ? filter.filterEntries(await allEntries(), query).length : db.entries.count(); },
    async listEntries(query?: VocabFilterQuery) { const entries = await allEntries(); return query ? filter.filterEntries(entries, query) : entries.sort((a, b) => a.english.localeCompare(b.english)); },
    async getEntry(entryId) { const value = await db.entries.get(entryId); return value ? valid(VocabEntrySchema, value) : null; },
    async getEntriesByIds(ids) { return (await db.entries.bulkGet(ids)).filter((value): value is VocabEntry => value !== undefined).map(value => valid(VocabEntrySchema, value)); },
    async saveEntry(entry) { await db.entries.put(valid(VocabEntrySchema, entry)); },
    async bulkUpsertEntries(entries, onProgress): Promise<BulkUpsertResult> {
      const parsed = entries.map(value => valid(VocabEntrySchema, value));
      let insertedCount = 0, updatedCount = 0;
      const total = parsed.length, chunkSize = 300;
      for (let start = 0; start < total; start += chunkSize) {
        const chunk = parsed.slice(start, start + chunkSize);
        await db.transaction('rw', db.entries, async () => {
          const keys = chunk.map(e => [e.deckId, e.englishNormalized] as [string, string]);
          const existing = await db.entries.where('[deckId+englishNormalized]').anyOf(keys).toArray();
          const byKey = new Map(existing.map(e => [`${e.deckId}\u0000${e.englishNormalized}`, e]));
          for (const entry of chunk) {
            const mapKey = `${entry.deckId}\u0000${entry.englishNormalized}`;
            const old = byKey.get(mapKey);
            if (old) {
              const merged: VocabEntry = {
                ...old,
                ...entry,
                id: old.id,
                srs: old.srs,
                createdAt: old.createdAt,
                translations: {
                  ru: [...new Set([...old.translations.ru, ...entry.translations.ru])],
                  uk: [...new Set([...old.translations.uk, ...entry.translations.uk])],
                },
                ipa: {
                  general: entry.ipa.general || old.ipa.general,
                  uk: entry.ipa.uk || old.ipa.uk,
                  us: entry.ipa.us || old.ipa.us,
                },
                examples: [
                  ...old.examples,
                  ...entry.examples.filter(
                    (ex) => !old.examples.some((prev) => prev.english === ex.english)
                  ),
                ],
                synonyms: [...new Set([...old.synonyms, ...entry.synonyms])],
                antonyms: [...new Set([...old.antonyms, ...entry.antonyms])],
                collocations: [...new Set([...old.collocations, ...entry.collocations])],
                tags: [...new Set([...old.tags, ...entry.tags])],
                notes: entry.notes || old.notes,
              };
              await db.entries.put(merged);
              byKey.set(mapKey, merged);
              updatedCount++;
            } else {
              await db.entries.put(entry);
              byKey.set(mapKey, entry);
              insertedCount++;
            }
          }
        });
        onProgress?.(Math.min(start + chunk.length, total), total);
      }
      return { insertedCount, updatedCount };
    },
    async deleteEntry(entryId) {
      await db.transaction('rw', db.entries, db.reviewLogs, db.mistakeRecords, async () => {
        await db.entries.delete(entryId); await db.reviewLogs.where('entryId').equals(entryId).delete(); await db.mistakeRecords.where('entryId').equals(entryId).delete();
      });
    },
    async listDueEntries(nowIso, deckId, limit) {
      const now = Date.parse(nowIso); if (!Number.isFinite(now)) throw new RangeError('Invalid nowIso');
      const entries = (await allEntries()).filter(e => Date.parse(e.srs.dueAt) <= now && (!deckId || e.deckId === deckId)).sort((a, b) => Date.parse(a.srs.dueAt) - Date.parse(b.srs.dueAt));
      return limit === undefined ? entries : entries.slice(0, Math.max(0, limit));
    },
    async addReviewLog(log) { await db.reviewLogs.add(valid(ReviewLogSchema, log)); },
    async listReviewLogs(limit) { const values = await db.reviewLogs.orderBy('reviewedAt').reverse().toArray(); return values.slice(0, limit).map(value => valid(ReviewLogSchema, value)); },
    async saveStudySession(session) { await db.studySessions.put(valid(StudySessionSchema, session)); },
    async listStudySessions(limit) { const values = await db.studySessions.orderBy('startedAt').reverse().toArray(); return values.slice(0, limit).map(value => valid(StudySessionSchema, value)); },
    async recordMistake(entryId, deckId, mode, wrongAnswer, nowIso) {
      return db.transaction('rw', db.mistakeRecords, async () => {
        const existing = await db.mistakeRecords.where('[entryId+mode]').equals([entryId, mode]).first();
        const record: MistakeRecord = existing ? { ...existing, errorCount: existing.errorCount + 1, lastMistakeAt: nowIso, resolved: false, resolvedAt: undefined, lastWrongAnswer: wrongAnswer }
          : { id: id(), entryId, deckId, mode, errorCount: 1, lastMistakeAt: nowIso, resolved: false, lastWrongAnswer: wrongAnswer };
        await db.mistakeRecords.put(valid(MistakeRecordSchema, record)); return record;
      });
    },
    async resolveMistake(entryId, nowIso) { await db.transaction('rw', db.mistakeRecords, async () => { const list = await db.mistakeRecords.where('entryId').equals(entryId).toArray(); for (const record of list) await db.mistakeRecords.put({ ...record, resolved: true, resolvedAt: nowIso }); }); },
    async listMistakes(onlyUnresolved = false) { const values = await db.mistakeRecords.toArray(); return values.filter(value => !onlyUnresolved || !value.resolved).map(value => valid(MistakeRecordSchema, value)); },
    async saveNmtAttempt(attempt) { await db.nmtAttempts.put(valid(NmtAttemptSchema, attempt)); },
    async listNmtAttempts(limit) { const values = await db.nmtAttempts.orderBy('completedAt').reverse().toArray(); return values.slice(0, limit).map(value => valid(NmtAttemptSchema, value)); },
    async getDailyProgress(date) { const value = await db.dailyProgress.get(date); return value ? valid(DailyProgressSchema, value) : null; },
    async incrementDailyProgress(date, delta: DailyProgressDelta) {
      return db.transaction('rw', db.dailyProgress, async () => {
        const prior = await db.dailyProgress.get(date) ?? { date, reviewedCount: 0, newLearnedCount: 0, correctCount: 0, studySeconds: 0 };
        const next = valid(DailyProgressSchema, { ...prior, reviewedCount: prior.reviewedCount + (delta.reviewedCount ?? 0), newLearnedCount: prior.newLearnedCount + (delta.newLearnedCount ?? 0), correctCount: prior.correctCount + (delta.correctCount ?? 0), studySeconds: prior.studySeconds + (delta.studySeconds ?? 0) });
        await db.dailyProgress.put(next); return next;
      });
    },
    async listDailyProgress(fromDate, toDate) { let values = await db.dailyProgress.toArray(); if (fromDate) values = values.filter(v => v.date >= fromDate); if (toDate) values = values.filter(v => v.date <= toDate); return values.sort((a, b) => a.date.localeCompare(b.date)).map(value => valid(DailyProgressSchema, value)); },
    async getSettings() { const value = await db.settings.get('default'); return value ? valid(UserSettingsSchema, value) : DEFAULT_USER_SETTINGS; },
    async saveSettings(settings) { await db.settings.put(valid(UserSettingsSchema, settings)); },
    async exportBackupBundle(nowIso = new Date().toISOString()) {
      const settings = await this.getSettings();
      const course = includeCourse
        ? {
            completed: await listCompletedCourseUnits(),
            checkpoints: await listCourseCheckpoints(),
            examAttempts: await listOfficialAttempts(),
            plan: await getCoursePlan(),
            profile: await getLocalProfile(),
          }
        : undefined;
      return valid(BackupBundleSchema, { schemaVersion: 1, app: 'vocabulary-os', exportedAt: nowIso, decks: await this.listDecks(), entries: await allEntries(),
        reviewLogs: (await db.reviewLogs.toArray()).map(v => valid(ReviewLogSchema, v)), studySessions: (await db.studySessions.toArray()).map(v => valid(StudySessionSchema, v)),
        mistakeRecords: (await db.mistakeRecords.toArray()).map(v => valid(MistakeRecordSchema, v)), nmtAttempts: (await db.nmtAttempts.toArray()).map(v => valid(NmtAttemptSchema, v)),
        dailyProgress: (await db.dailyProgress.toArray()).map(v => valid(DailyProgressSchema, v)), settings,
        ...(course ? { course } : {}) });
    },
    async restoreBackupBundle(bundle, mode) {
      const data = valid(BackupBundleSchema, bundle);
      await db.transaction('rw', [db.decks, db.entries, db.reviewLogs, db.studySessions, db.mistakeRecords, db.nmtAttempts, db.dailyProgress, db.settings], async () => {
        if (mode === 'replace') await Promise.all([db.decks.clear(), db.entries.clear(), db.reviewLogs.clear(), db.studySessions.clear(), db.mistakeRecords.clear(), db.nmtAttempts.clear(), db.dailyProgress.clear(), db.settings.clear()]);
        await db.decks.bulkPut(data.decks); await db.entries.bulkPut(data.entries); await db.reviewLogs.bulkPut(data.reviewLogs); await db.studySessions.bulkPut(data.studySessions);
        await db.mistakeRecords.bulkPut(data.mistakeRecords); await db.nmtAttempts.bulkPut(data.nmtAttempts);
        for (const progress of data.dailyProgress) {
          if (mode === 'merge') { const old = await db.dailyProgress.get(progress.date); if (old) { await db.dailyProgress.put({ date: progress.date, reviewedCount: Math.max(old.reviewedCount, progress.reviewedCount), newLearnedCount: Math.max(old.newLearnedCount, progress.newLearnedCount), correctCount: Math.max(old.correctCount, progress.correctCount), studySeconds: Math.max(old.studySeconds, progress.studySeconds) }); continue; } }
          await db.dailyProgress.put(progress);
        }
        await db.settings.put(data.settings);
      });
      if (includeCourse && data.course) {
        if (mode === 'replace') {
          await applyCourseSnapshot(data.course);
        } else {
          await mergeCourseSnapshot(data.course);
        }
      }
    },
    async clearAllData() {
      await db.transaction('rw', [db.decks, db.entries, db.reviewLogs, db.studySessions, db.mistakeRecords, db.nmtAttempts, db.dailyProgress, db.settings], async () => {
        await Promise.all([db.decks.clear(), db.entries.clear(), db.reviewLogs.clear(), db.studySessions.clear(), db.mistakeRecords.clear(), db.nmtAttempts.clear(), db.dailyProgress.clear(), db.settings.clear()]); await db.settings.put(DEFAULT_USER_SETTINGS);
      });
      if (includeCourse) {
        await clearCourseData();
      }
    },
  };
}
