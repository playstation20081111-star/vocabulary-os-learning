import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { completeCourseUnit, exportCourseProgress, getCourseCheckpoint, getCoursePlan, listCompletedCourseUnits, mergeCourseProgress, saveCourseCheckpoint, saveCoursePlan } from '../../src/storage/course-progress';

describe('course progress storage', () => {
  it('persists the selected course plan and rejects reversed levels', async () => {
    const plan = { id: 'current', startLevel: 'B1', targetLevel: 'C1', goal: 'work' } as const;
    await saveCoursePlan(plan);
    expect(await getCoursePlan()).toEqual(plan);
    await expect(saveCoursePlan({ ...plan, targetLevel: 'A1' })).rejects.toThrow();
    expect(await getCoursePlan()).toEqual(plan);
  });
  it('persists and merges progress without removing existing units', async () => {
    await completeCourseUnit('a1-starting-from-zero');
    await mergeCourseProgress(JSON.stringify({
      version: 1,
      completed: [{ unitId: 'a1-first-steps', completedAt: '2025-01-01T00:00:00.000Z' }],
    }));
    const backup = await exportCourseProgress();
    await mergeCourseProgress(backup);
    expect((await listCompletedCourseUnits()).map(row => row.unitId).sort()).toEqual([
      'a1-first-steps', 'a1-starting-from-zero',
    ]);
    await expect(mergeCourseProgress('{"version":1,"completed":[{}]}')).rejects.toThrow();
    expect(await listCompletedCourseUnits()).toHaveLength(2);
  });
  it('restores a lesson step and clears it on completion', async () => {
    await saveCourseCheckpoint('checkpoint-test', 3);
    expect((await getCourseCheckpoint('checkpoint-test'))?.step).toBe(3);
    await completeCourseUnit('checkpoint-test');
    expect(await getCourseCheckpoint('checkpoint-test')).toBeNull();
  });
});
