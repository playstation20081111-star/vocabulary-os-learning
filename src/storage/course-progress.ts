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
const CheckpointSchema = z.object({
  unitId: z.string().min(1),
  step: z.number().int().min(0).max(500),
  updatedAt: z.string().datetime(),
});
export type CourseCheckpoint = z.infer<typeof CheckpointSchema>;
const LocalProfileSchema = z.object({
  id: z.literal('local'),
  name: z.string().trim().max(60),
});
export type LocalProfile = z.infer<typeof LocalProfileSchema>;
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
  checkpoints!: Table<CourseCheckpoint, string>;
  profiles!: Table<LocalProfile, string>;

  constructor() {
    super('vocabulary-os-course');
    this.version(1).stores({ completed: '&unitId, completedAt' });
    this.version(2).stores({ completed: '&unitId, completedAt', examAttempts: '&id, examId, completedAt' });
    this.version(3).stores({ completed: '&unitId, completedAt', examAttempts: '&id, examId, completedAt', plans: '&id' });
    this.version(4).stores({ completed: '&unitId, completedAt', examAttempts: '&id, examId, completedAt', plans: '&id', checkpoints: '&unitId, updatedAt' });
    this.version(5).stores({ completed: '&unitId, completedAt', examAttempts: '&id, examId, completedAt', plans: '&id', checkpoints: '&unitId, updatedAt', profiles: '&id' });
  }
}

let database: CourseDatabase | undefined;
const getDatabase = () => database ??= new CourseDatabase();

export async function getLocalProfile(): Promise<LocalProfile | null> {
  const row = await getDatabase().profiles.get('local');
  return row ? LocalProfileSchema.parse(row) : null;
}

export async function saveLocalProfile(profile: LocalProfile): Promise<void> {
  await getDatabase().profiles.put(LocalProfileSchema.parse(profile));
}

export async function getCoursePlan(): Promise<CoursePlan> {
  const row = await getDatabase().plans.get('current');
  return row ? CoursePlanSchema.parse(row) : { ...DEFAULT_COURSE_PLAN };
}

export async function saveCoursePlan(plan: CoursePlan): Promise<void> {
  await getDatabase().plans.put(CoursePlanSchema.parse(plan));
}

export async function getCourseCheckpoint(unitId: string): Promise<CourseCheckpoint | null> {
  const row = await getDatabase().checkpoints.get(unitId);
  return row ? CheckpointSchema.parse(row) : null;
}

export async function saveCourseCheckpoint(unitId: string, step: number): Promise<void> {
  await getDatabase().checkpoints.put(CheckpointSchema.parse({ unitId, step, updatedAt: new Date().toISOString() }));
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
  const db = getDatabase();
  await db.transaction('rw', db.completed, db.checkpoints, async () => {
    await db.completed.put(row);
    await db.checkpoints.delete(unitId);
  });
}

const CourseBackupSchema = z.object({
  version: z.literal(1),
  completed: z.array(CourseProgressSchema).max(10000),
  plan: CoursePlanSchema.optional(),
  checkpoints: z.array(CheckpointSchema).max(10000).optional(),
});

export async function exportCourseProgress(): Promise<string> {
  return JSON.stringify({ version: 1, completed: await listCompletedCourseUnits(), plan: await getCoursePlan(), checkpoints: await getDatabase().checkpoints.toArray() }, null, 2);
}

export async function mergeCourseProgress(json: string): Promise<void> {
  const backup = CourseBackupSchema.parse(JSON.parse(json) as unknown);
  const db = getDatabase();
  await db.transaction('rw', db.completed, db.plans, db.checkpoints, async () => {
    if (backup.plan && !(await db.plans.get('current'))) await db.plans.put(backup.plan);
    for (const row of backup.completed) {
      const existing = await db.completed.get(row.unitId);
      if (!existing || Date.parse(row.completedAt) > Date.parse(existing.completedAt)) {
        await db.completed.put(row);
      }
    }
    for (const checkpoint of backup.checkpoints ?? []) {
      if (await db.completed.get(checkpoint.unitId)) continue;
      const existing = await db.checkpoints.get(checkpoint.unitId);
      if (!existing || Date.parse(checkpoint.updatedAt) > Date.parse(existing.updatedAt)) {
        await db.checkpoints.put(checkpoint);
      }
    }
  });
}

export async function listCourseCheckpoints(): Promise<CourseCheckpoint[]> {
  return (await getDatabase().checkpoints.toArray()).map((row) =>
    CheckpointSchema.parse(row)
  );
}

export async function applyCourseSnapshot(snapshot: {
  completed: CourseProgress[];
  checkpoints: CourseCheckpoint[];
  examAttempts: OfficialAttempt[];
  plan: CoursePlan;
}): Promise<void> {
  const db = getDatabase();
  await db.transaction(
    'rw',
    [db.completed, db.checkpoints, db.examAttempts, db.plans],
    async () => {
      await Promise.all([
        db.completed.clear(),
        db.checkpoints.clear(),
        db.examAttempts.clear(),
      ]);
      await db.plans.put(CoursePlanSchema.parse(snapshot.plan));
      if (snapshot.completed.length > 0) {
        await db.completed.bulkPut(
          snapshot.completed.map((row) => CourseProgressSchema.parse(row))
        );
      }
      const completedSet = new Set(snapshot.completed.map((c) => c.unitId));
      const activeCheckpoints = snapshot.checkpoints
        .filter((cp) => !completedSet.has(cp.unitId))
        .map((cp) => CheckpointSchema.parse(cp));
      if (activeCheckpoints.length > 0) {
        await db.checkpoints.bulkPut(activeCheckpoints);
      }
      if (snapshot.examAttempts.length > 0) {
        await db.examAttempts.bulkPut(
          snapshot.examAttempts.map((a) => OfficialAttemptSchema.parse(a))
        );
      }
    }
  );
}
