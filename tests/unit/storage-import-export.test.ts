import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { createVocabularyStorage } from '../../src/storage';
import { createImportExportService } from '../../src/import-export';
import type { VocabEntry } from '../../src/contracts/models';

const storages: Array<ReturnType<typeof createVocabularyStorage>> = [];
function storage() { const value = createVocabularyStorage(`test-${crypto.randomUUID()}`); storages.push(value); return value; }
const now = '2026-12-15T10:00:00.000Z';
function entry(id: string, english = id): VocabEntry { return { id, deckId: 'd', kind: 'word', english, englishNormalized: english.toLowerCase(), translations: { ru: [`ru-${english}`], uk: [] }, ipa: {}, partOfSpeech: 'noun', examples: [], synonyms: [], antonyms: [], collocations: [], tags: [], srs: { status: 'new', easeFactor: 2.5, intervalDays: 0, repetitions: 0, lapses: 0, dueAt: now }, createdAt: now, updatedAt: now }; }
afterEach(async () => { await Promise.all(storages.splice(0).map(s => s.clearAllData())); });
function readBlob(blob: Blob, mode: 'text' | 'arrayBuffer'): Promise<string | ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader(); reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(reader.result as string | ArrayBuffer);
    if (mode === 'text') reader.readAsText(blob); else reader.readAsArrayBuffer(blob);
  });
}

describe('IndexedDB storage', () => {
  it('persists validated entries, progress, settings, and backup restoration', async () => {
    const db = storage(); await db.initialize();
    await db.saveDeck({ id: 'd', title: 'Deck', isNmt: false, createdAt: now, updatedAt: now });
    await db.saveEntry(entry('one', 'one'));
    const progress = await db.incrementDailyProgress('2026-12-15', { reviewedCount: 3, correctCount: 2, studySeconds: 60 });
    expect(progress.reviewedCount).toBe(3);
    expect((await db.getEntry('one'))?.english).toBe('one');
    const backup = await db.exportBackupBundle(now);
    const restored = storage(); await restored.initialize(); await restored.restoreBackupBundle(backup, 'replace');
    expect(await restored.countEntries()).toBe(1);
    expect((await restored.getDailyProgress('2026-12-15'))?.correctCount).toBe(2);
    expect(await restored.listDecks()).toHaveLength(1);
  });
  it('bulk upserts in progress batches and merges translations without resetting learning state', async () => {
    const db = storage(); await db.initialize(); await db.saveDeck({ id: 'd', title: 'Deck', isNmt: false, createdAt: now, updatedAt: now });
    const base = entry('original', 'hello'); base.srs = { ...base.srs, status: 'review', repetitions: 4, intervalDays: 10 };
    await db.saveEntry(base);
    const replacement = entry('new-id', 'hello'); replacement.translations.uk = ['привіт'];
    const progress: number[] = [];
    const result = await db.bulkUpsertEntries([replacement], done => progress.push(done));
    expect(result.updatedCount).toBe(1); expect(progress).toEqual([1]);
    const value = (await db.listEntries())[0]!;
    expect(value.id).toBe('original'); expect(value.srs.repetitions).toBe(4); expect(value.translations.uk).toEqual(['привіт']);
  });
});

describe('import and export', () => {
  it('imports delimited text, skips invalid rows and protects existing records on repeat', async () => {
    const db = storage(); await db.initialize(); const service = createImportExportService();
    const request = { source: 'apple - яблоко\n - перевод\nbook - книга', fileName: 'words.txt', deckId: 'd', duplicateStrategy: 'skip' as const };
    const first = await service.importEntries(request, db);
    expect(first.importedCount).toBe(2); expect(first.errorCount).toBe(1); expect(first.issues[0]?.rowNumber).toBe(2);
    const second = await service.importEntries(request, db);
    expect(second.importedCount).toBe(0); expect(second.skippedCount).toBe(2); expect(await db.countEntries()).toBe(2);
  });
  it('accepts a one-column TXT word list and imports structured JSON vocab entries', async () => {
    const db = storage(); await db.initialize(); const service = createImportExportService();
    const txt = await service.importEntries({ source: 'word-only', fileName: 'list.txt', deckId: 'd', duplicateStrategy: 'skip' }, db);
    expect(txt.importedCount).toBe(1);
    const jsonEntry = entry('json-id', 'structured');
    jsonEntry.translations.uk = ['структуровано'];
    const json = await service.importEntries({ source: JSON.stringify([jsonEntry]), fileName: 'entries.json', deckId: 'd', duplicateStrategy: 'skip' }, db);
    expect(json.importedCount).toBe(1);
    expect((await db.listEntries()).find(item => item.english === 'structured')?.translations.uk).toEqual(['структуровано']);
  });
  it('parses quoted CSV, validates malformed rows, and supports XLSX roundtrip', async () => {
    const db = storage(); await db.initialize(); const service = createImportExportService();
    const csv = 'english,translation_ru,translation_uk\n"ice cream","мороженое, пломбир",морозиво\ncat,,';
    const result = await service.importEntries({ source: csv, fileName: 'words.csv', deckId: 'd', duplicateStrategy: 'skip' }, db);
    expect(result.importedCount).toBe(1); expect(result.errorCount).toBe(1);
    const xlsxBlob = await service.exportVocabulary(db, { format: 'xlsx' });
    const xlsx = new Uint8Array(await readBlob(xlsxBlob.blob, 'arrayBuffer') as ArrayBuffer);
    const next = storage(); await next.initialize();
    const read = await service.importEntries({ source: xlsx.buffer, fileName: 'words.xlsx', deckId: 'd', duplicateStrategy: 'skip' }, next);
    expect(read.importedCount).toBe(1);
  });
  it('handles a 5,000-row import in batches and exports a valid backup', async () => {
    const db = storage(); await db.initialize(); const service = createImportExportService();
    const rows = ['english,translation_ru', ...Array.from({ length: 5000 }, (_, i) => `word${i},перевод${i}`)].join('\n');
    const progress: number[] = [];
    const result = await service.importEntries({ source: rows, fileName: 'big.csv', deckId: 'd', duplicateStrategy: 'skip' }, db, p => progress.push(p.processedRows));
    expect(result.importedCount).toBe(5000); expect(await db.countEntries()).toBe(5000); expect(progress.at(-1)).toBe(5000);
    const backup = await service.exportVocabulary(db, { format: 'json_backup', nowIso: now });
    const parsed: unknown = JSON.parse(await readBlob(backup.blob, 'text') as string);
    expect((parsed as { entries: unknown[] }).entries).toHaveLength(5000);
  }, 20_000);
  it('supports update and duplicate strategies without losing the original entry', async () => {
    const db = storage(); await db.initialize(); const service = createImportExportService();
    const first = await service.importEntries({ source: 'run - бежать', fileName: 'words.txt', deckId: 'd', duplicateStrategy: 'skip' }, db);
    expect(first.importedCount).toBe(1);
    const update = await service.importEntries({ source: 'run - бегать', fileName: 'words.txt', deckId: 'd', duplicateStrategy: 'update' }, db);
    expect(update.updatedCount).toBe(1); expect(await db.countEntries()).toBe(1);
    expect((await db.listEntries())[0]?.translations.ru).toEqual(['бежать', 'бегать']);
    const duplicate = await service.importEntries({ source: 'run - бежать', fileName: 'words.txt', deckId: 'd', duplicateStrategy: 'duplicate' }, db);
    expect(duplicate.importedCount).toBe(1); expect(await db.countEntries()).toBe(2);
  });
  it('merges multiple meanings of the same word inside a single import file without duplicating', async () => {
    const db = storage(); await db.initialize(); const service = createImportExportService();
    const txt = 'run - бежать\nrun - управлять\nrun\tзапускать\tзапускати';
    const result = await service.importEntries({ source: txt, fileName: 'multi.txt', deckId: 'd', duplicateStrategy: 'update' }, db);
    expect(result.errorCount).toBe(0);
    expect(await db.countEntries()).toBe(1);
    const saved = (await db.listEntries())[0]!;
    expect(saved.translations.ru).toEqual(['бежать', 'управлять', 'запускать']);
    expect(saved.translations.uk).toEqual(['запускати']);
  });
});
