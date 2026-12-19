import { describe, expect, it } from 'vitest';
import {
  CEFR_LEVELS,
  COURSE_UNITS,
  GRAMMAR_LESSONS,
  PLACEMENT_QUESTIONS,
  getCoursePath,
  getGrammarLesson,
  getLessonsForLevel,
  gradeGrammarAnswer,
  gradePlacement,
} from '../../src/core/curriculum';

describe('CEFR course and textbook', () => {
  it('contains lessons and course units at every CEFR level', () => {
    for (const level of CEFR_LEVELS) {
      expect(getLessonsForLevel(level).length).toBeGreaterThan(0);
      expect(COURSE_UNITS.some((unit) => unit.level === level)).toBe(true);
    }
  });

  it('covers all twelve English tense and aspect forms', () => {
    const requiredIds = [
      'present-simple', 'present-continuous', 'past-simple', 'past-continuous',
      'present-perfect', 'present-perfect-continuous', 'past-perfect',
      'past-perfect-continuous', 'future-will', 'future-continuous',
      'future-perfect', 'future-perfect-continuous',
    ];
    for (const id of requiredIds) expect(getGrammarLesson(id)).toBeDefined();
  });

  it('includes passive, conditionals, reported speech, and advanced topics', () => {
    const ids = new Set(GRAMMAR_LESSONS.map((lesson) => lesson.id));
    for (const id of [
      'passive-voice', 'conditionals-zero-first', 'conditionals-second-third',
      'third-conditional', 'mixed-conditionals', 'reported-speech',
      'relative-clauses', 'subjunctive', 'inversion', 'register-and-hedging',
    ]) expect(ids.has(id)).toBe(true);
  });

  it('gives each course unit tasks across five learning skills', () => {
    for (const unit of COURSE_UNITS) {
      expect(unit.practice.vocabulary.trim()).not.toBe('');
      expect(unit.practice.listening.trim()).not.toBe('');
      expect(unit.practice.reading.trim()).not.toBe('');
      expect(unit.practice.writing.trim()).not.toBe('');
      expect(unit.practice.speaking.trim()).not.toBe('');
      for (const lessonId of unit.lessonIds) expect(getGrammarLesson(lessonId)).toBeDefined();
    }
  });

  it('returns a level-ordered path and respects the selected bounds', () => {
    const path = getCoursePath('B1', 'C1', 'nmt');
    expect(path.length).toBeGreaterThan(0);
    expect(path.every((unit) => ['B1', 'B2', 'C1'].includes(unit.level))).toBe(true);
    expect(path.some((unit) => unit.level === 'A2')).toBe(false);
    expect(path.some((unit) => unit.level === 'C2')).toBe(false);
    const indexes = path.map((unit) => CEFR_LEVELS.indexOf(unit.level));
    expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
    const nmtUnitOrder = path.filter((unit) => unit.level === 'B1').map((unit) => unit.id);
    expect(nmtUnitOrder.indexOf('b1-grammar-in-use')).toBeLessThan(nmtUnitOrder.indexOf('b1-narratives'));
  });

  it('rejects a target level below the start level', () => {
    expect(() => getCoursePath('B2', 'A2')).toThrow(RangeError);
  });

  it('grades placement estimates at low and high boundaries', () => {
    expect(gradePlacement({}).estimatedLevel).toBe('A1');
    expect(gradePlacement(Object.fromEntries(PLACEMENT_QUESTIONS.map((question) => [question.id, question.answerIndex]))).estimatedLevel).toBe('C2');
    const oneWrong = Object.fromEntries(PLACEMENT_QUESTIONS.map((question, index) => [question.id, index === 0 ? (question.answerIndex + 1) % 3 : question.answerIndex]));
    expect(gradePlacement(oneWrong).correct).toBe(11);
    expect(gradePlacement(oneWrong).total).toBe(PLACEMENT_QUESTIONS.length);
  });

  it('checks textbook answers against the real answer key', () => {
    const lesson = getGrammarLesson('present-simple');
    expect(lesson).toBeDefined();
    expect(gradeGrammarAnswer('present-simple', lesson!.answerIndex)?.isCorrect).toBe(true);
    expect(gradeGrammarAnswer('present-simple', (lesson!.answerIndex + 1) % 3)?.isCorrect).toBe(false);
    expect(gradeGrammarAnswer('present-simple', Number.NaN)?.isCorrect).toBe(false);
    expect(gradeGrammarAnswer('not-a-lesson', 0)).toBeUndefined();
  });
});
