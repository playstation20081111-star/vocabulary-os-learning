import { describe, expect, it } from 'vitest';
import { DeckSchema, VocabEntrySchema } from '../../src/contracts/models';
import {
  STARTER_PACKS,
  buildCourseUnitVocabRecords,
  buildStarterPackRecords,
  getRecommendedPackIds,
} from '../../src/core/starter-packs';
import { BUILT_IN_PRACTICE_PAPERS } from '../../src/core/practice-paper';
import { COURSE_UNITS } from '../../src/core/curriculum';

describe('starter vocabulary packs and built-in exams', () => {
  it('builds valid Deck and VocabEntry records for every starter pack', () => {
    const nowIso = '2026-12-19T12:00:00.000Z';
    let totalEntries = 0;

    for (const pack of STARTER_PACKS) {
      const { deck, entries } = buildStarterPackRecords(pack.id, 'ru', nowIso);
      expect(() => DeckSchema.parse(deck)).not.toThrow();
      expect(entries.length).toBeGreaterThanOrEqual(20);
      totalEntries += entries.length;
      for (const entry of entries) {
        expect(() => VocabEntrySchema.parse(entry)).not.toThrow();
        expect(entry.translations.ru.length).toBeGreaterThan(0);
        expect(entry.translations.uk.length).toBeGreaterThan(0);
        expect(entry.examples.length).toBeGreaterThan(0);
        expect(entry.srs.status).toBe('new');
      }
    }

    expect(totalEntries).toBeGreaterThanOrEqual(140);
  });

  it('recommends matching packs for onboarding levels and goals', () => {
    expect(getRecommendedPackIds('A1', 'balanced')).toContain('starter-a1');
    expect(getRecommendedPackIds('B1', 'nmt')).toContain('starter-nmt');
    expect(getRecommendedPackIds('B2', 'conversation')).toContain('starter-phrasal');
  });

  it('builds valid SRS vocabulary records for every course unit', () => {
    const nowIso = '2026-12-19T12:00:00.000Z';
    for (const unit of COURSE_UNITS) {
      const rec = buildCourseUnitVocabRecords(unit.id, unit.level, 'ru', nowIso);
      expect(rec).not.toBeNull();
      expect(() => DeckSchema.parse(rec!.deck)).not.toThrow();
      expect(rec!.entries.length).toBe(3);
      for (const entry of rec!.entries) {
        expect(() => VocabEntrySchema.parse(entry)).not.toThrow();
      }
    }
  });

  it('provides three offline built-in practice papers with explanations', () => {
    expect(BUILT_IN_PRACTICE_PAPERS.length).toBe(3);
    for (const paper of BUILT_IN_PRACTICE_PAPERS) {
      expect(paper.questions.length).toBeGreaterThanOrEqual(16);
      for (const q of paper.questions) {
        expect(q.explanation && q.explanation.length > 5).toBe(true);
      }
    }
  });
});
