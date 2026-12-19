import type {
  DailyProgress,
  Deck,
  MistakeRecord,
  NmtAttempt,
  ReviewLog,
  StreakState,
  StudySession,
  UserSettings,
  VocabEntry,
} from '@contracts/models';
import type {
  CourseCheckpoint,
  CoursePlan,
  CourseProgress,
  OfficialAttempt,
} from '@storage/course-progress';
import { computeStreakSummary } from '@core/streak';

export interface UserDataSnapshot {
  displayName: string;
  decks: Deck[];
  entries: VocabEntry[];
  reviewLogs: ReviewLog[];
  studySessions: StudySession[];
  mistakeRecords: MistakeRecord[];
  nmtAttempts: NmtAttempt[];
  dailyProgress: DailyProgress[];
  courseCompleted: CourseProgress[];
  courseCheckpoints: CourseCheckpoint[];
  examAttempts: OfficialAttempt[];
  coursePlan: CoursePlan;
  settings: UserSettings;
  streak: StreakState;
}

export interface SnapshotCounts {
  decks: number;
  entries: number;
  courseUnits: number;
  sessions: number;
  reviewLogs: number;
  nmtAttempts: number;
  examAttempts: number;
  daysTracked: number;
  mistakes: number;
  currentStreak: number;
  longestStreak: number;
}

export interface MergePreview {
  local: SnapshotCounts;
  remote: SnapshotCounts;
  merged: SnapshotCounts;
  addedFromLocal: {
    decks: number;
    entries: number;
    courseUnits: number;
    sessions: number;
    attempts: number;
  };
  duplicatesPrevented: number;
}

export function getSnapshotCounts(snap: UserDataSnapshot): SnapshotCounts {
  return {
    decks: snap.decks.length,
    entries: snap.entries.length,
    courseUnits: snap.courseCompleted.length,
    sessions: snap.studySessions.length,
    reviewLogs: snap.reviewLogs.length,
    nmtAttempts: snap.nmtAttempts.length,
    examAttempts: snap.examAttempts.length,
    daysTracked: snap.dailyProgress.length,
    mistakes: snap.mistakeRecords.length,
    currentStreak: snap.streak.currentStreak,
    longestStreak: snap.streak.longestStreak,
  };
}

export function hasMeaningfulLocalData(snap: UserDataSnapshot): boolean {
  return (
    snap.decks.length > 0 ||
    snap.entries.length > 0 ||
    snap.courseCompleted.length > 0 ||
    snap.courseCheckpoints.length > 0 ||
    snap.studySessions.length > 0 ||
    snap.reviewLogs.length > 0 ||
    snap.nmtAttempts.length > 0 ||
    snap.examAttempts.length > 0 ||
    snap.dailyProgress.some(
      (d) => d.reviewedCount > 0 || d.newLearnedCount > 0 || d.studySeconds >= 60
    )
  );
}

function normTitle(title: string): string {
  return title.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}

function uniq(values: string[]): string[] {
  return [...new Set(values.map((v) => v.trim()).filter(Boolean))];
}

function compareSrsProgress(a: VocabEntry, b: VocabEntry): number {
  const rank = { new: 0, learning: 1, review: 2, mastered: 3 } as const;
  if (rank[a.srs.status] !== rank[b.srs.status]) {
    return rank[a.srs.status] - rank[b.srs.status];
  }
  if (a.srs.repetitions !== b.srs.repetitions) {
    return a.srs.repetitions - b.srs.repetitions;
  }
  if (a.srs.intervalDays !== b.srs.intervalDays) {
    return a.srs.intervalDays - b.srs.intervalDays;
  }
  return Date.parse(a.srs.lastReviewedAt ?? a.updatedAt) - Date.parse(b.srs.lastReviewedAt ?? b.updatedAt);
}

function mergeTwoEntries(primary: VocabEntry, secondary: VocabEntry, deckId: string): VocabEntry {
  const betterSrs = compareSrsProgress(primary, secondary) >= 0 ? primary.srs : secondary.srs;
  const newer = Date.parse(primary.updatedAt) >= Date.parse(secondary.updatedAt) ? primary : secondary;
  const older = newer === primary ? secondary : primary;

  const seenEx = new Set<string>();
  const mergedExamples = [...primary.examples, ...secondary.examples].filter((ex) => {
    const key = ex.english.trim().toLocaleLowerCase();
    if (seenEx.has(key)) return false;
    seenEx.add(key);
    return true;
  });

  return {
    ...older,
    ...newer,
    id: primary.id,
    deckId,
    srs: betterSrs,
    translations: {
      ru: uniq([...primary.translations.ru, ...secondary.translations.ru]).slice(0, 20),
      uk: uniq([...primary.translations.uk, ...secondary.translations.uk]).slice(0, 20),
    },
    ipa: {
      uk: newer.ipa.uk || older.ipa.uk,
      us: newer.ipa.us || older.ipa.us,
      general: newer.ipa.general || older.ipa.general,
    },
    examples: mergedExamples.slice(0, 20),
    synonyms: uniq([...primary.synonyms, ...secondary.synonyms]).slice(0, 25),
    antonyms: uniq([...primary.antonyms, ...secondary.antonyms]).slice(0, 25),
    collocations: uniq([...primary.collocations, ...secondary.collocations]).slice(0, 25),
    tags: uniq([...primary.tags, ...secondary.tags]).slice(0, 30),
    notes: newer.notes || older.notes,
    createdAt:
      Date.parse(primary.createdAt) <= Date.parse(secondary.createdAt)
        ? primary.createdAt
        : secondary.createdAt,
    updatedAt: newer.updatedAt,
  };
}

export interface MergeResult {
  merged: UserDataSnapshot;
  duplicatesPrevented: number;
}

export function mergeUserDataSnapshots(
  local: UserDataSnapshot,
  remote: UserDataSnapshot,
  now: Date = new Date()
): MergeResult {
  let duplicatesPrevented = 0;

  // 1. Decks: keep remote deck IDs canonical; remap local decks with identical normalized title
  const deckMap = new Map<string, Deck>();
  const deckIdByTitle = new Map<string, string>();
  const localDeckRemap = new Map<string, string>();

  for (const d of remote.decks) {
    deckMap.set(d.id, d);
    deckIdByTitle.set(normTitle(d.title), d.id);
  }
  for (const d of local.decks) {
    const byId = deckMap.get(d.id);
    if (byId) {
      duplicatesPrevented++;
      const newer = Date.parse(byId.updatedAt) >= Date.parse(d.updatedAt) ? byId : d;
      deckMap.set(d.id, {
        ...newer,
        id: byId.id,
        description: newer.description || byId.description || d.description,
      });
      localDeckRemap.set(d.id, byId.id);
      continue;
    }
    const existingByTitleId = deckIdByTitle.get(normTitle(d.title));
    if (existingByTitleId) {
      duplicatesPrevented++;
      localDeckRemap.set(d.id, existingByTitleId);
      continue;
    }
    deckMap.set(d.id, d);
    deckIdByTitle.set(normTitle(d.title), d.id);
    localDeckRemap.set(d.id, d.id);
  }

  // 2. Entries: deduplicate by id and by (deckId + englishNormalized), keeping higher SRS
  const entryById = new Map<string, VocabEntry>();
  const entryIdByKey = new Map<string, string>();

  for (const e of remote.entries) {
    entryById.set(e.id, e);
    entryIdByKey.set(`${e.deckId}\u0000${e.englishNormalized}`, e.id);
  }

  for (const e of local.entries) {
    const mappedDeckId = localDeckRemap.get(e.deckId) ?? e.deckId;
    const byId = entryById.get(e.id);
    if (byId) {
      duplicatesPrevented++;
      entryById.set(e.id, mergeTwoEntries(byId, e, byId.deckId));
      continue;
    }
    const normKey = `${mappedDeckId}\u0000${e.englishNormalized}`;
    const existingKeyId = entryIdByKey.get(normKey);
    if (existingKeyId) {
      duplicatesPrevented++;
      const primary = entryById.get(existingKeyId)!;
      entryById.set(existingKeyId, mergeTwoEntries(primary, e, mappedDeckId));
      continue;
    }
    const adjusted: VocabEntry = { ...e, deckId: mappedDeckId };
    entryById.set(adjusted.id, adjusted);
    entryIdByKey.set(normKey, adjusted.id);
  }

  // 3. Review logs: union by id
  const logMap = new Map<string, ReviewLog>();
  for (const r of remote.reviewLogs) logMap.set(r.id, r);
  for (const r of local.reviewLogs) {
    if (logMap.has(r.id)) {
      duplicatesPrevented++;
    } else {
      logMap.set(r.id, { ...r, deckId: localDeckRemap.get(r.deckId) ?? r.deckId });
    }
  }

  // 4. Study sessions: union by id (keep highest completedItems)
  const sessionMap = new Map<string, StudySession>();
  for (const s of remote.studySessions) sessionMap.set(s.id, s);
  for (const s of local.studySessions) {
    const existing = sessionMap.get(s.id);
    if (existing) {
      duplicatesPrevented++;
      sessionMap.set(s.id, existing.completedItems >= s.completedItems ? existing : s);
    } else {
      sessionMap.set(s.id, {
        ...s,
        deckId: s.deckId ? (localDeckRemap.get(s.deckId) ?? s.deckId) : undefined,
      });
    }
  }

  // 5. Mistakes: union by (entryId + mode) keeping max errorCount and latest status
  const mistakeMap = new Map<string, MistakeRecord>();
  for (const m of remote.mistakeRecords) {
    mistakeMap.set(`${m.entryId}\u0000${m.mode}`, m);
  }
  for (const m of local.mistakeRecords) {
    const key = `${m.entryId}\u0000${m.mode}`;
    const existing = mistakeMap.get(key);
    if (existing) {
      duplicatesPrevented++;
      const latest = Date.parse(existing.lastMistakeAt) >= Date.parse(m.lastMistakeAt) ? existing : m;
      const existingResolvedMs = existing.resolvedAt ? Date.parse(existing.resolvedAt) || 0 : 0;
      const localResolvedMs = m.resolvedAt ? Date.parse(m.resolvedAt) || 0 : 0;
      const latestResolved = existingResolvedMs >= localResolvedMs ? existing : m;
      const isResolved =
        existing.resolved && m.resolved
          ? true
          : (Date.parse(latestResolved.resolvedAt ?? '1970-01-01') >=
              Date.parse(latest.lastMistakeAt) &&
            latestResolved.resolved);
      mistakeMap.set(key, {
        ...existing,
        errorCount: Math.max(existing.errorCount, m.errorCount),
        lastMistakeAt: latest.lastMistakeAt,
        lastWrongAnswer: latest.lastWrongAnswer ?? existing.lastWrongAnswer,
        resolved: isResolved,
        resolvedAt: isResolved ? (existing.resolvedAt ?? m.resolvedAt) : undefined,
      });
    } else {
      mistakeMap.set(key, { ...m, deckId: localDeckRemap.get(m.deckId) ?? m.deckId });
    }
  }

  // 6. NMT & official exam attempts: union by id
  const nmtMap = new Map<string, NmtAttempt>();
  for (const a of remote.nmtAttempts) nmtMap.set(a.id, a);
  for (const a of local.nmtAttempts) {
    if (nmtMap.has(a.id)) duplicatesPrevented++;
    else nmtMap.set(a.id, a);
  }

  const examMap = new Map<string, OfficialAttempt>();
  for (const a of remote.examAttempts) examMap.set(a.id, a);
  for (const a of local.examAttempts) {
    if (examMap.has(a.id)) duplicatesPrevented++;
    else examMap.set(a.id, a);
  }

  // 7. Daily progress: per-date max (never double-counts synced days)
  const dayMap = new Map<string, DailyProgress>();
  for (const d of remote.dailyProgress) dayMap.set(d.date, d);
  for (const d of local.dailyProgress) {
    const existing = dayMap.get(d.date);
    if (existing) {
      duplicatesPrevented++;
      dayMap.set(d.date, {
        date: d.date,
        reviewedCount: Math.max(existing.reviewedCount, d.reviewedCount),
        newLearnedCount: Math.max(existing.newLearnedCount, d.newLearnedCount),
        correctCount: Math.max(existing.correctCount, d.correctCount),
        studySeconds: Math.max(existing.studySeconds, d.studySeconds),
      });
    } else {
      dayMap.set(d.date, d);
    }
  }

  // 8. Completed course units: union by unitId (preserve earliest completion or latest?)
  // Keep latest completedAt as existing course-progress.ts merge does.
  const unitMap = new Map<string, CourseProgress>();
  for (const u of remote.courseCompleted) unitMap.set(u.unitId, u);
  for (const u of local.courseCompleted) {
    const existing = unitMap.get(u.unitId);
    if (existing) {
      duplicatesPrevented++;
      if (Date.parse(u.completedAt) > Date.parse(existing.completedAt)) {
        unitMap.set(u.unitId, u);
      }
    } else {
      unitMap.set(u.unitId, u);
    }
  }

  // 9. Checkpoints: skip completed units, keep latest updatedAt
  const cpMap = new Map<string, CourseCheckpoint>();
  for (const cp of remote.courseCheckpoints) {
    if (!unitMap.has(cp.unitId)) cpMap.set(cp.unitId, cp);
  }
  for (const cp of local.courseCheckpoints) {
    if (unitMap.has(cp.unitId)) {
      duplicatesPrevented++;
      continue;
    }
    const existing = cpMap.get(cp.unitId);
    if (existing) {
      duplicatesPrevented++;
      if (Date.parse(cp.updatedAt) > Date.parse(existing.updatedAt)) {
        cpMap.set(cp.unitId, cp);
      }
    } else {
      cpMap.set(cp.unitId, cp);
    }
  }

  // 10. Settings & plan: latest updatedAt wins, preserving reminder lastNotifiedByType union
  const remoteTime = Date.parse(remote.settings.updatedAt) || 0;
  const localTime = Date.parse(local.settings.updatedAt) || 0;
  const winnerSettings = remoteTime >= localTime ? remote.settings : local.settings;
  const mergedSettings: UserSettings = {
    ...winnerSettings,
    reminders: {
      ...winnerSettings.reminders,
      lastNotifiedByType: {
        ...local.settings.reminders.lastNotifiedByType,
        ...remote.settings.reminders.lastNotifiedByType,
      },
    },
    updatedAt: now.toISOString(),
  };

  const coursePlan =
    remoteTime >= localTime ? remote.coursePlan : local.coursePlan;
  const displayName = remote.displayName.trim() || local.displayName.trim();

  // 11. Recompute streak deterministically from merged history
  const dailyProgress = [...dayMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  const courseCompleted = [...unitMap.values()];
  const studySessions = [...sessionMap.values()];
  const nmtAttempts = [...nmtMap.values()];
  const examAttempts = [...examMap.values()];

  const recomputed = computeStreakSummary({
    dailyProgress,
    courseCompleted,
    studySessions,
    nmtAttempts,
    examAttempts,
    storedLongestStreak: Math.max(local.streak.longestStreak, remote.streak.longestStreak),
    now,
  });

  const merged: UserDataSnapshot = {
    displayName,
    decks: [...deckMap.values()],
    entries: [...entryById.values()],
    reviewLogs: [...logMap.values()],
    studySessions,
    mistakeRecords: [...mistakeMap.values()],
    nmtAttempts,
    dailyProgress,
    courseCompleted,
    courseCheckpoints: [...cpMap.values()],
    examAttempts,
    coursePlan,
    settings: mergedSettings,
    streak: {
      currentStreak: recomputed.currentStreak,
      longestStreak: recomputed.longestStreak,
      lastActiveDate: recomputed.lastActiveDate,
      updatedAtIso: now.toISOString(),
    },
  };

  return { merged, duplicatesPrevented };
}

export function buildMergePreview(
  local: UserDataSnapshot,
  remote: UserDataSnapshot,
  now: Date = new Date()
): MergePreview {
  const { merged, duplicatesPrevented } = mergeUserDataSnapshots(local, remote, now);
  const localCounts = getSnapshotCounts(local);
  const remoteCounts = getSnapshotCounts(remote);
  const mergedCounts = getSnapshotCounts(merged);
  return {
    local: localCounts,
    remote: remoteCounts,
    merged: mergedCounts,
    addedFromLocal: {
      decks: Math.max(0, mergedCounts.decks - remoteCounts.decks),
      entries: Math.max(0, mergedCounts.entries - remoteCounts.entries),
      courseUnits: Math.max(0, mergedCounts.courseUnits - remoteCounts.courseUnits),
      sessions: Math.max(0, mergedCounts.sessions - remoteCounts.sessions),
      attempts: Math.max(
        0,
        mergedCounts.nmtAttempts +
          mergedCounts.examAttempts -
          (remoteCounts.nmtAttempts + remoteCounts.examAttempts)
      ),
    },
    duplicatesPrevented,
  };
}
