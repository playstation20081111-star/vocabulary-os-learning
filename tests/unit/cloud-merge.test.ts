import { describe, expect, it } from 'vitest';
import {
  buildMergePreview,
  mergeUserDataSnapshots,
  type UserDataSnapshot,
} from '../../src/app/cloud-merge';
import { DEFAULT_USER_SETTINGS, type VocabEntry } from '../../src/contracts/models';

function makeEntry(overrides: Partial<VocabEntry> & { id: string; deckId: string; english: string }): VocabEntry {
  return {
    id: overrides.id,
    deckId: overrides.deckId,
    kind: 'word',
    english: overrides.english,
    englishNormalized: overrides.english.trim().toLowerCase(),
    translations: overrides.translations ?? { ru: ['пример'], uk: ['приклад'] },
    ipa: overrides.ipa ?? {},
    partOfSpeech: 'noun',
    examples: overrides.examples ?? [],
    synonyms: overrides.synonyms ?? [],
    antonyms: overrides.antonyms ?? [],
    collocations: overrides.collocations ?? [],
    tags: overrides.tags ?? [],
    srs: overrides.srs ?? {
      status: 'new',
      easeFactor: 2.5,
      intervalDays: 0,
      repetitions: 0,
      lapses: 0,
      dueAt: '2026-05-10T00:00:00.000Z',
    },
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:00:00.000Z',
  };
}

function emptySnap(): UserDataSnapshot {
  return {
    displayName: '',
    decks: [],
    entries: [],
    reviewLogs: [],
    studySessions: [],
    mistakeRecords: [],
    nmtAttempts: [],
    dailyProgress: [],
    courseCompleted: [],
    courseCheckpoints: [],
    examAttempts: [],
    coursePlan: { id: 'current', startLevel: 'A1', targetLevel: 'B2', goal: 'balanced' },
    settings: { ...DEFAULT_USER_SETTINGS },
    streak: { currentStreak: 0, longestStreak: 0, updatedAtIso: '2026-05-10T00:00:00.000Z' },
  };
}

describe('guest-to-account merge engine', () => {
  it('deduplicates decks and entries while keeping higher SRS progress', () => {
    const local = emptySnap();
    local.decks = [
      { id: 'local-deck-1', title: 'Core B1', isNmt: false, createdAt: '2026-05-01T00:00:00Z', updatedAt: '2026-05-02T00:00:00Z' },
    ];
    local.entries = [
      makeEntry({
        id: 'e-local-1',
        deckId: 'local-deck-1',
        english: 'Resilient',
        translations: { ru: ['устойчивый', 'гибкий'], uk: ['стійкий'] },
        srs: { status: 'mastered', easeFactor: 2.7, intervalDays: 30, repetitions: 6, lapses: 0, dueAt: '2026-06-09T00:00:00Z' },
      }),
      makeEntry({
        id: 'e-local-2',
        deckId: 'local-deck-1',
        english: 'Momentum',
      }),
    ];

    const remote = emptySnap();
    remote.decks = [
      { id: 'remote-deck-1', title: 'core b1', isNmt: false, createdAt: '2026-04-01T00:00:00Z', updatedAt: '2026-04-02T00:00:00Z' },
    ];
    remote.entries = [
      makeEntry({
        id: 'e-remote-1',
        deckId: 'remote-deck-1',
        english: 'resilient',
        translations: { ru: ['стойкий'], uk: ['витривалий'] },
        srs: { status: 'learning', easeFactor: 2.5, intervalDays: 1, repetitions: 1, lapses: 0, dueAt: '2026-05-11T00:00:00Z' },
      }),
    ];

    const { merged, duplicatesPrevented } = mergeUserDataSnapshots(local, remote, new Date(2026, 4, 10, 12, 0, 0));
    expect(merged.decks).toHaveLength(1);
    expect(merged.entries).toHaveLength(2);
    expect(duplicatesPrevented).toBe(2);

    const resilient = merged.entries.find((e) => e.englishNormalized === 'resilient')!;
    expect(resilient.srs.status).toBe('mastered');
    expect(resilient.srs.repetitions).toBe(6);
    expect(resilient.translations.ru).toContain('стойкий');
    expect(resilient.translations.ru).toContain('устойчивый');
  });

  it('merges dailyProgress without double-counting, drops completed checkpoints, and recomputes streak', () => {
    const local = emptySnap();
    local.dailyProgress = [
      { date: '2026-05-09', reviewedCount: 12, newLearnedCount: 4, correctCount: 10, studySeconds: 400 },
      { date: '2026-05-10', reviewedCount: 5, newLearnedCount: 2, correctCount: 5, studySeconds: 180 },
    ];
    local.courseCheckpoints = [
      { unitId: 'present-simple', step: 2, updatedAt: '2026-05-08T10:00:00.000Z' },
      { unitId: 'past-simple', step: 3, updatedAt: '2026-05-10T10:00:00.000Z' },
    ];

    const remote = emptySnap();
    remote.dailyProgress = [
      { date: '2026-05-09', reviewedCount: 8, newLearnedCount: 6, correctCount: 7, studySeconds: 300 },
      { date: '2026-05-08', reviewedCount: 10, newLearnedCount: 3, correctCount: 9, studySeconds: 500 },
    ];
    remote.courseCompleted = [
      { unitId: 'present-simple', completedAt: '2026-05-09T12:00:00.000Z' },
    ];

    const preview = buildMergePreview(local, remote, new Date(2026, 4, 10, 12, 0, 0));
    expect(preview.merged.courseUnits).toBe(1);
    expect(preview.merged.currentStreak).toBe(3);

    const { merged } = mergeUserDataSnapshots(local, remote, new Date(2026, 4, 10, 12, 0, 0));
    const may9 = merged.dailyProgress.find((d) => d.date === '2026-05-09')!;
    expect(may9.reviewedCount).toBe(12); // max(12, 8), NOT 20
    expect(may9.newLearnedCount).toBe(6); // max(4, 6), NOT 10
    expect(merged.courseCheckpoints.map((c) => c.unitId)).toEqual(['past-simple']);
  });
});
