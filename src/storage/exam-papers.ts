import Dexie, { type Table } from 'dexie';
import { z } from 'zod';
import { ExamPaperSchema, type ExamPaper } from '../core/exam-papers';

export interface StructuredPaper { kind: 'structured'; id: string; title: string; paper: ExamPaper }
export interface PdfPaper {
  kind: 'pdf'; id: string; title: string; durationMinutes: number;
  file: Blob; answers: string; choices: string[];
}
export type StoredPaper = StructuredPaper | PdfPaper;
const AttemptSchema = z.object({
  id: z.string().min(1), paperId: z.string().min(1), title: z.string().min(1),
  completedAt: z.string().datetime(), elapsedSeconds: z.number().int().min(0),
  score: z.number().int().min(0), total: z.number().int().positive(),
  answers: z.record(z.union([z.string(), z.number().int().min(0)])),
});
export type PaperAttempt = z.infer<typeof AttemptSchema>;
export interface PaperDraft {
  id: 'current'; paper: StoredPaper; started: number; index: number;
  answers: Record<string, string | number>;
}

class PapersDatabase extends Dexie {
  papers!: Table<StoredPaper, string>;
  attempts!: Table<PaperAttempt, string>;
  drafts!: Table<PaperDraft, string>;
  constructor() {
    super('aura-exam-papers');
    this.version(1).stores({ papers: '&id', attempts: '&id, paperId, completedAt' });
    this.version(2).stores({ papers: '&id', attempts: '&id, paperId, completedAt', drafts: '&id' });
  }
}
let db: PapersDatabase | undefined;
const database = () => db ??= new PapersDatabase();

export async function saveStructuredPaper(paper: ExamPaper): Promise<void> {
  const parsed = ExamPaperSchema.parse(paper);
  await database().papers.put({ kind: 'structured', id: parsed.id, title: parsed.title, paper: parsed });
}
export async function savePdfPaper(paper: PdfPaper): Promise<void> {
  if (!paper.id || !paper.title.trim() || paper.file.size > 25_000_000 ||
    !/^[A-H]{1,500}$/.test(paper.answers) ||
    paper.choices.length !== paper.answers.length ||
    paper.choices.some((choices, index) => !/^[A-H]{2,8}$/.test(choices) || !choices.includes(paper.answers[index] ?? '')) ||
    !Number.isInteger(paper.durationMinutes) || paper.durationMinutes < 1 || paper.durationMinutes > 600 ||
    await paper.file.slice(0, 5).text() !== '%PDF-') throw new Error('Invalid PDF exam');
  await database().papers.put(paper);
}
export async function listPapers(): Promise<StoredPaper[]> {
  return database().papers.toArray();
}
export async function savePaperAttempt(attempt: PaperAttempt): Promise<void> {
  const parsed = AttemptSchema.parse(attempt);
  if (parsed.score > parsed.total) throw new Error('Invalid score');
  await database().attempts.put(parsed);
}
export async function completePaperAttempt(attempt: PaperAttempt): Promise<void> {
  const parsed = AttemptSchema.parse(attempt);
  if (parsed.score > parsed.total) throw new Error('Invalid score');
  const store = database();
  await store.transaction('rw', store.attempts, store.drafts, async () => {
    await store.attempts.put(parsed);
    await store.drafts.delete('current');
  });
}
export async function listPaperAttempts(): Promise<PaperAttempt[]> {
  return database().attempts.orderBy('completedAt').reverse().toArray();
}
export async function savePaperDraft(draft: PaperDraft): Promise<void> {
  await database().drafts.put(draft);
}
export async function loadPaperDraft(): Promise<PaperDraft | undefined> {
  return database().drafts.get('current');
}
export async function clearPaperDraft(): Promise<void> {
  await database().drafts.delete('current');
}
