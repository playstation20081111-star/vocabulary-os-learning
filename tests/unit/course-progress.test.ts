import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import {
  clearCourseData,
  completeCourseUnit,
  exportCourseProgress,
  getCourseCheckpoint,
  getCoursePlan,
  getLocalProfile,
  listCompletedCourseUnits,
  listOfficialAttempts,
  mergeCourseProgress,
  saveCourseCheckpoint,
  saveCoursePlan,
  saveLocalProfile,
  saveOfficialAttempt,
} from '../../src/storage/course-progress';
import { createVocabularyStorage } from '../../src/storage';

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
  it('includes course progress, plan, attempts, and profile inside unified backup bundles', async () => {
    await clearCourseData();
    const vocabDb = createVocabularyStorage(`unified-${crypto.randomUUID()}`, {
      includeCourseStorage: true,
    });
    await vocabDb.initialize();
    await saveCoursePlan({ id: 'current', startLevel: 'A2', targetLevel: 'B2', goal: 'nmt' });
    await completeCourseUnit('a2-unit-1');
    await saveCourseCheckpoint('a2-unit-2', 4);
    await saveLocalProfile({ id: 'local', name: 'Daria' });
    await saveOfficialAttempt({
      id: 'off-1',
      examId: 'nmt-2026',
      startedAt: '2026-12-19T10:00:00.000Z',
      completedAt: '2026-12-19T10:20:00.000Z',
      score: 28,
      total: 32,
    });

    const bundle = await vocabDb.exportBackupBundle('2026-12-19T10:25:00.000Z');
    expect(bundle.course?.completed.map((u) => u.unitId)).toEqual(['a2-unit-1']);
    expect(bundle.course?.checkpoints.map((c) => c.unitId)).toEqual(['a2-unit-2']);
    expect(bundle.course?.examAttempts).toHaveLength(1);
    expect(bundle.course?.plan.goal).toBe('nmt');
    expect(bundle.course?.profile?.name).toBe('Daria');

    await vocabDb.clearAllData();
    expect(await listCompletedCourseUnits()).toHaveLength(0);
    expect(await listOfficialAttempts()).toHaveLength(0);
    expect(await getLocalProfile()).toBeNull();

    await vocabDb.restoreBackupBundle(bundle, 'replace');
    expect((await listCompletedCourseUnits()).map((u) => u.unitId)).toEqual(['a2-unit-1']);
    expect((await getCourseCheckpoint('a2-unit-2'))?.step).toBe(4);
    expect(await listOfficialAttempts()).toHaveLength(1);
    expect((await getCoursePlan()).goal).toBe('nmt');
    expect((await getLocalProfile())?.name).toBe('Daria');

    await vocabDb.clearAllData();
  });
});
