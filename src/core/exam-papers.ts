import { z } from 'zod';

const ImageSchema = z.string().max(5_000_000).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/);
const BaseQuestion = z.object({
  id: z.string().min(1).max(100),
  prompt: z.string().min(1).max(10000),
  passage: z.string().max(30000).optional(),
  image: ImageSchema.optional(),
  explanation: z.string().max(3000).optional(),
});
const ChoiceQuestion = BaseQuestion.extend({
  kind: z.literal('choice'),
  options: z.array(z.string().min(1).max(2000)).min(2).max(12),
  answer: z.number().int().min(0),
}).refine(q => q.answer < q.options.length && new Set(q.options).size === q.options.length, 'Invalid answer or duplicate options');
const TextQuestion = BaseQuestion.extend({
  kind: z.literal('text'),
  answer: z.array(z.string().trim().min(1).max(2000)).min(1).max(30),
});
const QuestionSchema = z.union([ChoiceQuestion, TextQuestion]);
export const ExamPaperSchema = z.object({
  version: z.literal(1),
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(200),
  durationMinutes: z.number().int().min(1).max(600),
  source: z.string().max(500).optional(),
  questions: z.array(QuestionSchema).min(1).max(500),
}).refine(p => new Set(p.questions.map(q => q.id)).size === p.questions.length, 'Duplicate question IDs');
export type ExamPaper = z.infer<typeof ExamPaperSchema>;
export type ExamQuestion = ExamPaper['questions'][number];

export function parseExamPaper(json: string): ExamPaper {
  if (json.length > 15_000_000) throw new Error('File too large');
  return ExamPaperSchema.parse(JSON.parse(json) as unknown);
}

export function normalizeExamText(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").trim().replace(/\s+/g, ' ');
}
export function isPaperAnswerCorrect(question: ExamQuestion, answer: string | number | undefined) {
  return question.kind === 'choice' ? answer === question.answer
    : typeof answer === 'string' && question.answer.some(value => normalizeExamText(value) === normalizeExamText(answer));
}
export function gradePaper(paper: ExamPaper, answers: Readonly<Record<string, string | number>>) {
  const details = paper.questions.map(question => ({
    id: question.id,
    selected: answers[question.id] ?? null,
    correct: question.answer,
    isCorrect: isPaperAnswerCorrect(question, answers[question.id]),
  }));
  return { details, score: details.filter(item => item.isCorrect).length, total: details.length };
}
