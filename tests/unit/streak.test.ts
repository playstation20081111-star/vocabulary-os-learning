import { describe, expect, it } from 'vitest';
import { computeDailyGoalStatus, computeStreakSummary } from '../../src/core/streak';
import {
  isStreakRiskDueNow,
  markNotificationSent,
  shouldNotifyGoalCompleted,
  shouldNotifyNewStreakRecord,
} from '../../src/pwa/reminders';
import type { ReminderSettings } from '../../src/contracts/models';

describe('streak engine', () => {
  it('computes current and longest streak across consecutive local days', () => {
    const now = new Date(2026, 4, 10, 18, 0, 0); // 2026-05-10
    const summary = computeStreakSummary({
      dailyProgress: [
        { date: '2026-05-01', reviewedCount: 5, newLearnedCount: 0, correctCount: 4, studySeconds: 120 },
        { date: '2026-05-02', reviewedCount: 5, newLearnedCount: 0, correctCount: 4, studySeconds: 120 },
        { date: '2026-05-03', reviewedCount: 5, newLearnedCount: 0, correctCount: 4, studySeconds: 120 },
        { date: '2026-05-04', reviewedCount: 5, newLearnedCount: 0, correctCount: 4, studySeconds: 120 },
        { date: '2026-05-09', reviewedCount: 2, newLearnedCount: 1, correctCount: 2, studySeconds: 60 },
        { date: '2026-05-10', reviewedCount: 3, newLearnedCount: 0, correctCount: 3, studySeconds: 90 },
      ],
      now,
    });
    expect(summary.currentStreak).toBe(2);
    expect(summary.longestStreak).toBe(4);
    expect(summary.isActiveToday).toBe(true);
    expect(summary.activeDatesCount).toBe(6);
    expect(summary.last7ActiveFlags.slice(-2)).toEqual([true, true]);
  });

  it('keeps streak alive if active yesterday, resets to 0 after a missed day', () => {
    const now = new Date(2026, 4, 10, 10, 0, 0);
    const alive = computeStreakSummary({
      dailyProgress: [
        { date: '2026-05-08', reviewedCount: 5, newLearnedCount: 0, correctCount: 5, studySeconds: 120 },
        { date: '2026-05-09', reviewedCount: 5, newLearnedCount: 0, correctCount: 5, studySeconds: 120 },
      ],
      now,
    });
    expect(alive.currentStreak).toBe(2);
    expect(alive.isActiveToday).toBe(false);

    const broken = computeStreakSummary({
      dailyProgress: [
        { date: '2026-05-08', reviewedCount: 5, newLearnedCount: 0, correctCount: 5, studySeconds: 120 },
      ],
      now,
    });
    expect(broken.currentStreak).toBe(0);
    expect(broken.longestStreak).toBe(1);
  });

  it('computes daily goal completion accurately', () => {
    const incomplete = computeDailyGoalStatus(
      { date: '2026-05-10', reviewedCount: 10, newLearnedCount: 5, correctCount: 8, studySeconds: 600 },
      { dailyReviewTarget: 20, dailyNewWordsTarget: 10, dailyMinutesTarget: 15 }
    );
    expect(incomplete.isGoalMet).toBe(false);
    expect(incomplete.reviewsPercent).toBe(50);

    const met = computeDailyGoalStatus(
      { date: '2026-05-10', reviewedCount: 20, newLearnedCount: 10, correctCount: 18, studySeconds: 900 },
      { dailyReviewTarget: 20, dailyNewWordsTarget: 10, dailyMinutesTarget: 15 }
    );
    expect(met.isGoalMet).toBe(true);
    expect(met.overallPercent).toBe(100);
  });
});

describe('anti-spam motivation notifications', () => {
  const base: ReminderSettings = {
    enabled: true,
    timeLocal: '19:00',
    daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
    goalCompletedEnabled: true,
    streakRiskEnabled: true,
    streakRiskTimeLocal: '21:00',
    streakRecordEnabled: true,
  };

  it('triggers streak-risk only in evening when streak > 0 and inactive today, max once/day', () => {
    const evening = new Date(2026, 4, 10, 21, 15, 0);
    expect(isStreakRiskDueNow(base, 3, false, evening)).toBe(true);
    expect(isStreakRiskDueNow(base, 3, true, evening)).toBe(false);
    expect(isStreakRiskDueNow(base, 0, false, evening)).toBe(false);

    const sent = markNotificationSent(base, 'streakRisk', evening);
    expect(isStreakRiskDueNow(sent, 3, false, evening)).toBe(false);
  });

  it('triggers goal-completed and streak-record max once per day', () => {
    const now = new Date(2026, 4, 10, 16, 0, 0);
    expect(shouldNotifyGoalCompleted(base, true, now)).toBe(true);
    expect(shouldNotifyGoalCompleted(base, false, now)).toBe(false);
    const goalSent = markNotificationSent(base, 'goalCompleted', now);
    expect(shouldNotifyGoalCompleted(goalSent, true, now)).toBe(false);

    expect(shouldNotifyNewStreakRecord(base, 5, 4, now)).toBe(true);
    expect(shouldNotifyNewStreakRecord(base, 1, 0, now)).toBe(false);
    expect(shouldNotifyNewStreakRecord(base, 4, 4, now)).toBe(false);
    const recSent = markNotificationSent(base, 'streakRecord', now);
    expect(shouldNotifyNewStreakRecord(recSent, 6, 4, now)).toBe(false);
  });
});
