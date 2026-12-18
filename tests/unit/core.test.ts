import { describe, expect, it } from 'vitest';
import { createCoreServices } from '../../src/core';
import { DEFAULT_USER_SETTINGS, type VocabEntry } from '../../src/contracts/models';

const makeEntry = (id: string, english = id): VocabEntry => ({
  id, deckId: 'deck', kind: 'word', english, englishNormalized: english.toLowerCase(),
  translations: { ru: [`ru-${english}`], uk: [`uk-${english}`] }, ipa: {}, partOfSpeech: 'noun', examples: [],
  synonyms: [], antonyms: [], collocations: [], tags: [], srs: { status: 'new', easeFactor: 2.5, intervalDays: 0, repetitions: 0, lapses: 0, dueAt: '2026-12-15T00:00:00.000Z' },
  createdAt: '2026-12-15T00:00:00.000Z', updatedAt: '2026-12-15T00:00:00.000Z',
});

describe('core domain services', () => {
  const core = createCoreServices();
  it('schedules forgotten words soon and successful answers progressively later', () => {
    const start = core.srs.createInitialState('2026-12-15T12:00:00.000Z');
    const forgotten = core.srs.review(start, 'again', '2026-12-15T12:00:00.000Z');
    expect(Date.parse(forgotten.dueAt) - Date.parse('2026-12-15T12:00:00.000Z')).toBe(600_000);
    const remembered = core.srs.review(start, 'good', '2026-12-15T12:00:00.000Z');
    expect(remembered.intervalDays).toBe(1);
    expect(core.srs.review(remembered, 'good', '2026-12-16T12:00:00.000Z').intervalDays).toBeGreaterThan(remembered.intervalDays);
    expect(core.srs.previewIntervals(start).againMinutes).toBe(10);
  });
  it('checks spelling with exact accepted alternatives and reports character errors', () => {
    const correct = core.exercises.checkWrittenAnswer("Don't panic!", ['do not panic', "don't panic"]);
    expect(correct.isCorrect).toBe(true);
    expect(core.exercises.checkWrittenAnswer('cat', ['car']).isCorrect).toBe(false);
    expect(core.exercises.checkWrittenAnswer('cat', ['car']).charDiffs.some(part => part.status === 'wrong')).toBe(true);
  });
  it('creates valid multiple choice and refuses a pool without enough distinct distractors', () => {
    const target = makeEntry('one', 'one');
    const distractors = ['two', 'three', 'four'].map(id => makeEntry(id));
    const q = core.exercises.generateMultipleChoiceQuestion(target, distractors, 'en_to_native', 'both');
    expect(q.options).toHaveLength(4);
    expect(q.options.filter(option => option.isCorrect)).toHaveLength(1);
    expect(() => core.exercises.generateMultipleChoiceQuestion(target, [], 'en_to_native', 'ru')).toThrow();
  });
  it('generates contextual cloze and sentence builder only when context exists', () => {
    const target = { ...makeEntry('learn'), examples: [{ id: 'ex', english: 'We learn English every day.' }] };
    expect(core.exercises.generateClozeQuestion(target, [makeEntry('read')])?.sentenceWithGap).toContain('_____');
    expect(core.exercises.generateSentenceBuilder(target, 'both')?.correctTokens).toEqual(['We', 'learn', 'English', 'every', 'day.']);
    expect(core.exercises.generateClozeQuestion(makeEntry('none'), [])).toBeNull();
  });
  it('grades NMT answers and refuses invalid chronology', () => {
    const entry = { ...makeEntry('learn'), nmtTopic: 'education' as const, examples: [{ id: 'ex', english: 'We learn English.' }] };
    const set = core.nmt.buildUseOfEnglishSet([entry, makeEntry('read'), makeEntry('write')], { questionCount: 1 });
    expect(set.questions).toHaveLength(1);
    const q = set.questions[0]!;
    const attempt = core.nmt.gradeAttempt(set, { [q.id]: q.correctOptionId }, '2026-12-15T00:00:00.000Z', '2026-12-15T00:01:00.000Z');
    expect(attempt.score).toBe(1);
    expect(() => core.nmt.gradeAttempt(set, {}, '2026-12-16T00:00:00.000Z', '2026-12-15T00:00:00.000Z')).toThrow();
  });
  it('computes empty and real statistics, goal completion and streak', () => {
    const empty = core.stats.computeStatsSummary({ entries: [], dailyProgress: [], studySessions: [], mistakeRecords: [], settings: DEFAULT_USER_SETTINGS, nowIso: '2026-12-15T12:00:00.000Z' });
    expect(empty.totalEntries).toBe(0); expect(empty.accuracyPercent).toBeNull(); expect(empty.streakDays).toBe(0);
    const summary = core.stats.computeStatsSummary({ entries: [makeEntry('learn')], studySessions: [], mistakeRecords: [], settings: DEFAULT_USER_SETTINGS, nowIso: '2026-12-15T12:00:00.000Z',
      dailyProgress: [{ date: '2026-12-14', reviewedCount: 2, newLearnedCount: 0, correctCount: 1, studySeconds: 60 }, { date: '2026-12-15', reviewedCount: 2, newLearnedCount: 1, correctCount: 2, studySeconds: 60 }] });
    expect(summary.accuracyPercent).toBe(75); expect(summary.streakDays).toBe(2); expect(summary.dailyReviewCompletionPercent).toBe(10);
  });
  it('normalizes/filter searches translations, tags, and due state', () => {
    const entry = { ...makeEntry('test', 'Test'), tags: ['Exam'], translations: { ru: ['проверка'], uk: ['перевірка'] } };
    expect(core.filter.normalizeEnglish('  DON’T—Stop! ')).toBe("don't-stop");
    expect(core.filter.filterEntries([entry], { search: 'перевір' })).toHaveLength(1);
    expect(core.filter.filterEntries([entry], { tag: 'exam' })).toHaveLength(1);
    expect(core.filter.filterEntries([entry], { onlyDue: true, nowIso: '2026-12-15T00:00:00.000Z' })).toHaveLength(1);
  });
  it('masks whole words in cloze without corrupting longer words and supports NMT matching fallback', () => {
    const run = { ...makeEntry('run', 'run'), examples: [{ id: 'ex1', english: 'We keep running when we run fast.' }] };
    const cloze = core.exercises.generateClozeQuestion(run, [makeEntry('walk', 'walk')]);
    expect(cloze?.sentenceWithGap).toBe('We keep running when we _____ fast.');
    const matching = core.nmt.buildMatchingSet([makeEntry('alpha', 'alpha'), makeEntry('beta', 'beta')], { questionCount: 2 });
    expect(matching.questions).toHaveLength(2);
  });
});
