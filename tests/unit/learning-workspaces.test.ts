import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { GRAMMAR_LESSONS } from '../../src/core/curriculum';
import { getGrammarExamples, getGrammarGuide, getGrammarWorkbook, normalizeWorkbookAnswer } from '../../src/core/grammar-workbook';
import { gradePaper, parseExamPaper } from '../../src/core/exam-papers';
import { ORIGINAL_PRACTICE_PAPER } from '../../src/core/practice-paper';
import { getLocalProfile, saveLocalProfile } from '../../src/storage/course-progress';
import { completePaperAttempt, listPapers, listPaperAttempts, loadPaperDraft, savePaperAttempt, savePaperDraft, savePdfPaper, saveStructuredPaper } from '../../src/storage/exam-papers';
import { OFFICIAL_EXAMS, officialExamChoices } from '../../src/core/official-exams';

describe('grammar workbooks', () => {
  it('provides a guide and ten distinct exercises for every grammar topic', () => {
    for (const lesson of GRAMMAR_LESSONS) {
      const guide = getGrammarGuide(lesson.id);
      const items = getGrammarWorkbook(lesson.id);
      expect(guide?.formulas.length, lesson.id).toBeGreaterThan(0);
      expect(getGrammarExamples(lesson.id).length, lesson.id).toBeGreaterThanOrEqual(4);
      expect(items, lesson.id).toHaveLength(10);
      expect(new Set(items.map(item => item.id)).size, lesson.id).toBe(10);
      expect(new Set(items.map(item => item.sentence)).size, lesson.id).toBe(10);
      expect(items.every(item => item.answer && item.sentence), lesson.id).toBe(true);
    }
  });
  it('normalizes punctuation without accepting different words', () => {
    expect(normalizeWorkbookAnswer('  She IS ready! ')).toBe(normalizeWorkbookAnswer('She is ready.'));
    expect(normalizeWorkbookAnswer('She are ready.')).not.toBe(normalizeWorkbookAnswer('She is ready.'));
  });
});
describe('exam workspace', () => {
  it('grades the original paper and rejects malformed imports', () => {
    const paper = parseExamPaper(JSON.stringify(ORIGINAL_PRACTICE_PAPER));
    expect(paper.questions).toHaveLength(32);
    const first = paper.questions[0]!;
    expect(first.kind).toBe('choice');
    if (first.kind !== 'choice') throw new Error('Expected choice');
    expect(gradePaper(paper, { [first.id]: first.answer }).score).toBe(1);
    expect(gradePaper(paper, {}).score).toBe(0);
    expect(() => parseExamPaper(JSON.stringify({ ...paper, questions: [{ ...first, answer: 99 }] }))).toThrow();
    expect(() => parseExamPaper(JSON.stringify({ ...paper, questions: [first, first] }))).toThrow();
    expect(() => parseExamPaper(JSON.stringify({ ...paper, questions: [{ ...first, image: 'https://example.com/image.png' }] }))).toThrow();
  });
  it('grades typed answers against the supplied variants', () => {
    const paper = parseExamPaper(JSON.stringify({ version: 1, id: 'text', title: 'Gap fill', durationMinutes: 5,
      questions: [{ id: 'q', kind: 'text', prompt: 'She ___ here.', answer: ['is', 'was'] }] }));
    expect(gradePaper(paper, { q: ' IS ' }).score).toBe(1);
    expect(gradePaper(paper, { q: 'are' }).score).toBe(0);
  });
  it('keeps every official answer within its available choices', () => {
    for (const exam of OFFICIAL_EXAMS) {
      expect([...exam.answers].every((answer, index) => officialExamChoices(index).includes(answer)), exam.id).toBe(true);
    }
  });
  it('persists structured papers and attempts and rejects invalid PDFs', async () => {
    await saveStructuredPaper(ORIGINAL_PRACTICE_PAPER);
    expect((await listPapers()).some(p => p.id === ORIGINAL_PRACTICE_PAPER.id)).toBe(true);
    await expect(savePdfPaper({ kind: 'pdf', id: 'bad', title: 'Bad', durationMinutes: 20,
      file: new Blob(['not a PDF']), answers: 'A', choices: ['ABCD'] })).rejects.toThrow();
    await expect(savePaperAttempt({ id: 'attempt', paperId: 'p', title: 'Test',
      completedAt: '2026-01-01T00:00:00.000Z', elapsedSeconds: 3, score: 2, total: 1, answers: {} })).rejects.toThrow();
  });
  it('stores a local profile', async () => {
    await saveLocalProfile({ id: 'local', name: 'Alex' });
    expect(await getLocalProfile()).toEqual({ id: 'local', name: 'Alex' });
  });
  it('resumes a draft and clears it when the attempt is completed', async () => {
    const paper = ORIGINAL_PRACTICE_PAPER;
    await savePaperDraft({ id: 'current', paper: { kind: 'structured', id: paper.id, title: paper.title, paper },
      started: 123, index: 1, answers: { [paper.questions[0]!.id]: 0 } });
    expect((await loadPaperDraft())?.index).toBe(1);
    await completePaperAttempt({ id: 'finished', paperId: paper.id, title: paper.title,
      completedAt: '2026-01-01T00:00:00.000Z', elapsedSeconds: 3, score: 1, total: 32, answers: {} });
    expect(await loadPaperDraft()).toBeUndefined();
    expect((await listPaperAttempts()).some(attempt => attempt.id === 'finished')).toBe(true);
  });
});
