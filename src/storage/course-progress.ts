import Dexie, { type Table } from 'dexie';
import { z } from 'zod';

const CourseProgressSchema = z.object({
  unitId: z.string().min(1),
  completedAt: z.string().datetime(),
});
export type CourseProgress = z.infer<typeof CourseProgressSchema>;
const LevelSchema = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const CoursePlanSchema = z.object({
  id: z.literal('current'),
  startLevel: LevelSchema,
  targetLevel: LevelSchema,
  goal: z.enum(['balanced', 'conversation', 'nmt', 'work']),
}).refine(plan => LevelSchema.options.indexOf(plan.targetLevel) >= LevelSchema.options.indexOf(plan.startLevel));
export type CoursePlan = z.infer<typeof CoursePlanSchema>;
export const DEFAULT_COURSE_PLAN: CoursePlan = {
  id: 'current', startLevel: 'A1', targetLevel: 'C2', goal: 'balanced',
};
const OfficialAttemptSchema = z.object({
  id: z.string().min(1),
  examId: z.string().min(1),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime(),
  score: z.number().int().min(0),
  total: z.number().int().positive(),
});
export type OfficialAttempt = z.infer<typeof OfficialAttemptSchema>;

class CourseDatabase extends Dexie {
  completed!: Table<CourseProgress, string>;
  examAttempts!: Table<OfficialAttempt, string>;
  plans!: Table<CoursePlan, string>;

  constructor() {
    super('vocabulary-os-course');
    this.version(1).stores({ completed: '&unitId, completedAt' });
    this.version(2).stores({ completed: '&unitId, completedAt', examAttempts: '&id, examId, completedAt' });
    this.version(3).stores({ completed: '&unitId, completedAt', examAttempts: '&id, examId, completedAt', plans: '&id' });
  }
}

let database: CourseDatabase | undefined;
const getDatabase = () => database ??= new CourseDatabase();

export async function getCoursePlan(): Promise<CoursePlan> {
  const row = await getDatabase().plans.get('current');
  return row ? CoursePlanSchema.parse(row) : { ...DEFAULT_COURSE_PLAN };
}

export async function saveCoursePlan(plan: CoursePlan): Promise<void> {
  await getDatabase().plans.put(CoursePlanSchema.parse(plan));
}

export async function saveOfficialAttempt(attempt: OfficialAttempt): Promise<void> {
  await getDatabase().examAttempts.put(OfficialAttemptSchema.parse(attempt));
}

export async function listOfficialAttempts(): Promise<OfficialAttempt[]> {
  return (await getDatabase().examAttempts.orderBy('completedAt').reverse().toArray())
    .map(row => OfficialAttemptSchema.parse(row));
}

export async function listCompletedCourseUnits(): Promise<CourseProgress[]> {
  const rows = await getDatabase().completed.toArray();
  return rows.map(row => CourseProgressSchema.parse(row));
}

export async function completeCourseUnit(unitId: string): Promise<void> {
  const row = CourseProgressSchema.parse({ unitId, completedAt: new Date().toISOString() });
  await getDatabase().completed.put(row);
}

const CourseBackupSchema = z.object({
  version: z.literal(1),
  completed: z.array(CourseProgressSchema).max(10000),
  plan: CoursePlanSchema.optional(),
});

export async function exportCourseProgress(): Promise<string> {
  return JSON.stringify({ version: 1, completed: await listCompletedCourseUnits(), plan: await getCoursePlan() }, null, 2);
}

export async function mergeCourseProgress(json: string): Promise<void> {
  const backup = CourseBackupSchema.parse(JSON.parse(json) as unknown);
  const db = getDatabase();
  await db.transaction('rw', db.completed, db.plans, async () => {
    if (backup.plan && !(await db.plans.get('current'))) await db.plans.put(backup.plan);
    for (const row of backup.completed) {
      const existing = await db.completed.get(row.unitId);
      if (!existing || Date.parse(row.completedAt) > Date.parse(existing.completedAt)) {
        await db.completed.put(row);
      }
    }
  });
}
