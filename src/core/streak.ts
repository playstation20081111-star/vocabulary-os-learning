import type {
  DailyGoalSettings,
  DailyProgress,
  NmtAttempt,
  StreakState,
  StudySession,
} from '../contracts/models';

export interface CourseCompletionLike {
  unitId: string;
  completedAt: string;
}

export interface ExamAttemptLike {
  completedAt: string;
}

export interface StreakComputationInput {
  dailyProgress: DailyProgress[];
  courseCompleted?: CourseCompletionLike[];
  studySessions?: StudySession[];
  nmtAttempts?: NmtAttempt[];
  examAttempts?: ExamAttemptLike[];
  storedLongestStreak?: number;
  now?: Date;
}

export interface StreakSummary extends StreakState {
  isActiveToday: boolean;
  activeDatesCount: number;
  activeDatesSet: Set<string>;
  last7ActiveFlags: boolean[];
}

export interface DailyGoalStatus {
  reviewsDone: number;
  reviewsTarget: number;
  reviewsPercent: number;
  newDone: number;
  newTarget: number;
  newPercent: number;
  minutesDone: number;
  minutesTarget: number;
  minutesPercent: number;
  overallPercent: number;
  isGoalMet: boolean;
}

const DAY_MS = 86_400_000;

export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToLocalDateKey(isoString: string): string | null {
  const ms = Date.parse(isoString);
  if (!Number.isFinite(ms)) return null;
  return toLocalDateKey(new Date(ms));
}

function addLocalDays(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + deltaDays);
  return toLocalDateKey(dt);
}

function diffCalendarDays(earlierKey: string, laterKey: string): number {
  const [y1, m1, d1] = earlierKey.split('-').map(Number);
  const [y2, m2, d2] = laterKey.split('-').map(Number);
  const utc1 = Date.UTC(y1 ?? 1970, (m1 ?? 1) - 1, d1 ?? 1);
  const utc2 = Date.UTC(y2 ?? 1970, (m2 ?? 1) - 1, d2 ?? 1);
  return Math.round((utc2 - utc1) / DAY_MS);
}

export function collectActiveDateKeys(input: StreakComputationInput): Set<string> {
  const active = new Set<string>();

  for (const row of input.dailyProgress) {
    if (
      row.reviewedCount > 0 ||
      row.newLearnedCount > 0 ||
      row.studySeconds >= 60
    ) {
      active.add(row.date);
    }
  }

  for (const unit of input.courseCompleted ?? []) {
    const key = isoToLocalDateKey(unit.completedAt);
    if (key) active.add(key);
  }

  for (const session of input.studySessions ?? []) {
    if (session.completedItems > 0) {
      const key = isoToLocalDateKey(session.endedAt ?? session.startedAt);
      if (key) active.add(key);
    }
  }

  for (const attempt of input.nmtAttempts ?? []) {
    const key = isoToLocalDateKey(attempt.completedAt);
    if (key) active.add(key);
  }

  for (const attempt of input.examAttempts ?? []) {
    const key = isoToLocalDateKey(attempt.completedAt);
    if (key) active.add(key);
  }

  return active;
}

export function computeStreakSummary(input: StreakComputationInput): StreakSummary {
  const now = input.now ?? new Date();
  const todayKey = toLocalDateKey(now);
  const yesterdayKey = addLocalDays(todayKey, -1);
  const activeDatesSet = collectActiveDateKeys(input);
  const sortedDates = [...activeDatesSet].sort();

  const isActiveToday = activeDatesSet.has(todayKey);
  const lastActiveDate = sortedDates.length > 0 ? sortedDates[sortedDates.length - 1] : undefined;

  // Compute current streak: active today keeps counting backwards; if not active today yet,
  // yesterday keeps the streak alive until the day ends (otherwise reset to 0).
  let currentStreak = 0;
  const startKey = isActiveToday ? todayKey : activeDatesSet.has(yesterdayKey) ? yesterdayKey : null;
  if (startKey) {
    let cursor = startKey;
    while (activeDatesSet.has(cursor)) {
      currentStreak++;
      cursor = addLocalDays(cursor, -1);
    }
  }

  // Compute longest historical run across all active dates
  let historicalLongest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const dateKey of sortedDates) {
    if (prev && diffCalendarDays(prev, dateKey) === 1) {
      run++;
    } else {
      run = 1;
    }
    if (run > historicalLongest) historicalLongest = run;
    prev = dateKey;
  }

  const longestStreak = Math.max(
    historicalLongest,
    currentStreak,
    input.storedLongestStreak ?? 0
  );

  const last7ActiveFlags = Array.from({ length: 7 }, (_, i) =>
    activeDatesSet.has(addLocalDays(todayKey, -(6 - i)))
  );

  return {
    currentStreak,
    longestStreak,
    lastActiveDate,
    updatedAtIso: now.toISOString(),
    isActiveToday,
    activeDatesCount: activeDatesSet.size,
    activeDatesSet,
    last7ActiveFlags,
  };
}

export function computeDailyGoalStatus(
  todayProgress: DailyProgress | null | undefined,
  goals: DailyGoalSettings
): DailyGoalStatus {
  const reviewsDone = todayProgress?.reviewedCount ?? 0;
  const newDone = todayProgress?.newLearnedCount ?? 0;
  const minutesDone = Math.floor((todayProgress?.studySeconds ?? 0) / 60);

  const reviewsTarget = Math.max(1, goals.dailyReviewTarget);
  const newTarget = Math.max(0, goals.dailyNewWordsTarget);
  const minutesTarget = Math.max(1, goals.dailyMinutesTarget);

  const pct = (done: number, target: number) =>
    target <= 0 ? 100 : Math.min(100, Math.round((done / target) * 100));

  const reviewsPercent = pct(reviewsDone, reviewsTarget);
  const newPercent = pct(newDone, newTarget);
  const minutesPercent = pct(minutesDone, minutesTarget);

  const components = [reviewsPercent, minutesPercent, ...(newTarget > 0 ? [newPercent] : [])];
  const overallPercent = Math.round(
    components.reduce((sum, val) => sum + val, 0) / components.length
  );

  const isGoalMet =
    reviewsDone >= reviewsTarget &&
    minutesDone >= minutesTarget &&
    (newTarget === 0 || newDone >= newTarget);

  return {
    reviewsDone,
    reviewsTarget,
    reviewsPercent,
    newDone,
    newTarget,
    newPercent,
    minutesDone,
    minutesTarget,
    minutesPercent,
    overallPercent,
    isGoalMet,
  };
}
