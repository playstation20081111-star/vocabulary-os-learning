import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { createAppServices } from '../../src/app/services';

const services = createAppServices();

afterEach(async () => {
  await services.storage?.clearAllData();
});

describe('Stage C full services integration', () => {
  it('wires core, storage, and importExport with full persistence and zero fake stats', async () => {
    expect(services.availability).toEqual({
      core: true,
      storage: true,
      importExport: true,
    });

    const storage = services.storage!;
    const core = services.core!;
    const importExport = services.importExport!;

    await storage.initialize();

    // Clean state: zero fake metrics
    const initialEntries = await storage.listEntries();
    const initialProgress = await storage.listDailyProgress();
    const initialSessions = await storage.listStudySessions();
    const initialMistakes = await storage.listMistakes(false);
    const initialSettings = await storage.getSettings();

    const emptyStats = core.stats.computeStatsSummary({
      entries: initialEntries,
      dailyProgress: initialProgress,
      studySessions: initialSessions,
      mistakeRecords: initialMistakes,
      settings: initialSettings,
      nowIso: '2026-12-15T12:00:00.000Z',
    });
    expect(emptyStats.totalEntries).toBe(0);
    expect(emptyStats.streakDays).toBe(0);
    expect(emptyStats.accuracyPercent).toBeNull();

    // Import CSV with NMT examples + RU/UK translations
    const csv = [
      'english,translation_ru,translation_uk,example,nmt_topic',
      'resilient,устойчивый,стійкий,She remained resilient under pressure.,education',
      'carry out,выполнять,виконувати,They will carry out the research next week.,technology',
      'breakthrough,прорыв,прорив,Scientists announced a major breakthrough.,technology',
      'mitigate,смягчать,пом’якшувати,Policies help mitigate climate risks.,environment',
    ].join('\n');

    const importRes = await importExport.importEntries(
      {
        source: csv,
        fileName: 'nmt.csv',
        deckId: 'nmt-deck',
        newDeckTitle: 'NMT Core',
        duplicateStrategy: 'update',
      },
      storage
    );
    expect(importRes.importedCount).toBe(4);
    expect(importRes.errorCount).toBe(0);

    // SRS review + mistake recording + resolving
    const entries = await storage.listEntries();
    const first = entries[0]!;
    const nowIso = '2026-12-15T12:00:00.000Z';
    const nextSrs = core.srs.review(first.srs, 'again', nowIso);
    await storage.saveEntry({ ...first, srs: nextSrs, updatedAt: nowIso });
    await storage.recordMistake(first.id, first.deckId, 'spelling', 'resiliant', nowIso);
    expect(await storage.listMistakes(true)).toHaveLength(1);

    await storage.resolveMistake(first.id, '2026-12-15T12:05:00.000Z');
    expect(await storage.listMistakes(true)).toHaveLength(0);

    // NMT exam generation + grading + persistence
    const nmtSet = core.nmt.buildUseOfEnglishSet(entries, { questionCount: 2 });
    expect(nmtSet.questions.length).toBeGreaterThan(0);
    const answers = Object.fromEntries(
      nmtSet.questions.map((q) => [q.id, q.correctOptionId])
    );
    const attempt = core.nmt.gradeAttempt(
      nmtSet,
      answers,
      '2026-12-15T12:06:00.000Z',
      '2026-12-15T12:07:00.000Z'
    );
    await storage.saveNmtAttempt(attempt);
    expect((await storage.listNmtAttempts())[0]?.score).toBe(nmtSet.questions.length);

    // Backup export -> wipe -> restore
    const backup = await storage.exportBackupBundle('2026-12-15T12:10:00.000Z');
    await storage.clearAllData();
    expect(await storage.countEntries()).toBe(0);
    await storage.restoreBackupBundle(backup, 'replace');
    expect(await storage.countEntries()).toBe(4);
    expect(await storage.listNmtAttempts()).toHaveLength(1);
  });
});
