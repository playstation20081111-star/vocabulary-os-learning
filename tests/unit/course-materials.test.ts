import { describe, expect, it } from 'vitest';
import { COURSE_UNITS, GRAMMAR_LESSONS } from '../../src/core/curriculum';
import { COURSE_LESSON_MATERIALS, getCourseLessonMaterial, gradeCourseCheck, validateCourseMaterials } from '../../src/core/course-materials';
import { EXAM_RESOURCES, filterExamResources } from '../../src/core/exam-resources';
import { OFFICIAL_EXAMS, gradeOfficialExam, officialExamChoices } from '../../src/core/official-exams';
import { getGrammarExplanation } from '../../src/core/grammar-explanations';

describe('course materials', () => {
  it('provides reading, listening and vocabulary for every unit', () => {
    expect(validateCourseMaterials()).toEqual([]);
    expect(new Set(COURSE_LESSON_MATERIALS.map(item => item.unitId)).size).toBe(COURSE_UNITS.length);
    for (const unit of COURSE_UNITS) {
      const material = getCourseLessonMaterial(unit.id)!;
      expect(material.readingText.length).toBeGreaterThan(10);
      expect(material.listeningText.length).toBeGreaterThan(10);
      expect(material.vocabulary).toHaveLength(3);
    }
  });
  it('grades answers and rejects invalid indexes', () => {
    const question = COURSE_LESSON_MATERIALS[0]!.readingCheck;
    expect(gradeCourseCheck(question, question.answerIndex)?.isCorrect).toBe(true);
    expect(gradeCourseCheck(question, (question.answerIndex + 1) % 3)?.isCorrect).toBe(false);
    expect(gradeCourseCheck(question, -1)).toBeUndefined();
    expect(gradeCourseCheck(question, NaN)).toBeUndefined();
  });
  it('includes every grammar topic in the course path', () => {
    const included = new Set(COURSE_UNITS.flatMap(unit => unit.lessonIds));
    expect(GRAMMAR_LESSONS.filter(lesson => !included.has(lesson.id))).toEqual([]);
  });
  it('provides explanations in each interface language', () => {
    for (const lesson of GRAMMAR_LESSONS) {
      for (const language of ['en', 'ru', 'uk'] as const) {
        expect(getGrammarExplanation(lesson.id, language).length).toBeGreaterThan(20);
      }
    }
  });
});

describe('exam resource catalog', () => {
  it('provides valid answer keys for official demo booklets', () => {
    for (const exam of OFFICIAL_EXAMS) {
      expect(exam.answers).toHaveLength(32);
      [...exam.answers].forEach((answer, index) => expect(officialExamChoices(index)).toContain(answer));
      const answers = Object.fromEntries([...exam.answers].map((answer, index) => [index, answer]));
      expect(gradeOfficialExam(exam, answers).filter(answer => answer.isCorrect)).toHaveLength(32);
    }
  });
  it('has unique HTTPS sources and filters by year and name', () => {
    expect(new Set(EXAM_RESOURCES.map(item => item.id)).size).toBe(EXAM_RESOURCES.length);
    expect(EXAM_RESOURCES.every(item => item.url.startsWith('https://'))).toBe(true);
    expect(filterExamResources('NMT 2025')).toHaveLength(2);
    expect(filterExamResources('IELTS')).toHaveLength(1);
    expect(filterExamResources('unknown exam')).toHaveLength(0);
  });
});
