import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  DEFAULT_USER_SETTINGS,
  type DailyProgress,
  type Deck,
  type MistakeRecord,
  type NmtAttempt,
  type ReviewLog,
  type StreakState,
  type StudySession,
  type UserSettings,
  type VocabEntry,
} from '@contracts/models';
import type { IVocabularyStorage } from '@contracts/storage';
import {
  applyCourseSnapshot,
  getCoursePlan,
  getLocalProfile,
  listCompletedCourseUnits,
  listCourseCheckpoints,
  listOfficialAttempts,
  saveLocalProfile,
  type CourseCheckpoint,
  type CoursePlan,
  type CourseProgress,
  type OfficialAttempt,
} from './course-progress';
import { computeStreakSummary } from '@core/streak';
import { db, handleFirestoreError, OperationType } from './firebase';
import type { UserDataSnapshot } from './cloud-merge';

const BATCH_LIMIT = 350;
const QUERY_LIMIT = 1500;
const MERGED_UID_KEY = 'vocabulary-os.merged-uids.v1';

function safeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `id_${Date.now()}`;
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').slice(0, max);
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export function getMergedUids(): string[] {
  try {
    const raw = window.localStorage.getItem(MERGED_UID_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markUidMerged(uid: string): void {
  try {
    const next = [...new Set([...getMergedUids(), uid])];
    window.localStorage.setItem(MERGED_UID_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export async function readLocalSnapshot(
  storage: IVocabularyStorage,
  storedLongestStreak = 0
): Promise<UserDataSnapshot> {
  const [
    bundle,
    courseCompleted,
    courseCheckpoints,
    examAttempts,
    coursePlan,
    localProfile,
  ] = await Promise.all([
    storage.exportBackupBundle(),
    listCompletedCourseUnits(),
    listCourseCheckpoints(),
    listOfficialAttempts(),
    getCoursePlan(),
    getLocalProfile(),
  ]);

  const summary = computeStreakSummary({
    dailyProgress: bundle.dailyProgress,
    courseCompleted,
    studySessions: bundle.studySessions,
    nmtAttempts: bundle.nmtAttempts,
    examAttempts,
    storedLongestStreak,
  });

  return {
    displayName: localProfile?.name ?? '',
    decks: bundle.decks,
    entries: bundle.entries,
    reviewLogs: bundle.reviewLogs,
    studySessions: bundle.studySessions,
    mistakeRecords: bundle.mistakeRecords,
    nmtAttempts: bundle.nmtAttempts,
    dailyProgress: bundle.dailyProgress,
    courseCompleted,
    courseCheckpoints,
    examAttempts,
    coursePlan,
    settings: bundle.settings,
    streak: {
      currentStreak: summary.currentStreak,
      longestStreak: summary.longestStreak,
      lastActiveDate: summary.lastActiveDate,
      updatedAtIso: summary.updatedAtIso,
    },
  };
}

export async function writeLocalSnapshot(
  storage: IVocabularyStorage,
  snap: UserDataSnapshot
): Promise<void> {
  await storage.restoreBackupBundle(
    {
      schemaVersion: 1,
      app: 'vocabulary-os',
      exportedAt: new Date().toISOString(),
      decks: snap.decks,
      entries: snap.entries,
      reviewLogs: snap.reviewLogs,
      studySessions: snap.studySessions,
      mistakeRecords: snap.mistakeRecords,
      nmtAttempts: snap.nmtAttempts,
      dailyProgress: snap.dailyProgress,
      settings: snap.settings,
    },
    'replace'
  );
  await applyCourseSnapshot({
    completed: snap.courseCompleted,
    checkpoints: snap.courseCheckpoints,
    examAttempts: snap.examAttempts,
    plan: snap.coursePlan,
  });
  if (snap.displayName.trim()) {
    await saveLocalProfile({ id: 'local', name: snap.displayName.trim().slice(0, 60) });
  }
}

async function listOwnerCollection(
  uid: string,
  subcollection: string
): Promise<DocumentData[]> {
  const path = `users/${uid}/${subcollection}`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(QUERY_LIMIT)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRemoteSnapshot(
  uid: string
): Promise<{ exists: boolean; snapshot: UserDataSnapshot | null }> {
  const profilePath = `users/${uid}`;
  let profileData: DocumentData | undefined;
  try {
    const profileSnap = await getDoc(doc(db, 'users', uid));
    if (!profileSnap.exists()) {
      return { exists: false, snapshot: null };
    }
    profileData = profileSnap.data();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  const [
    decksRaw,
    entriesRaw,
    dailyRaw,
    courseUnitsRaw,
    checkpointsRaw,
    sessionsRaw,
    logsRaw,
    mistakesRaw,
    nmtRaw,
    examsRaw,
  ] = await Promise.all([
    listOwnerCollection(uid, 'decks'),
    listOwnerCollection(uid, 'entries'),
    listOwnerCollection(uid, 'dailyProgress'),
    listOwnerCollection(uid, 'courseUnits'),
    listOwnerCollection(uid, 'courseCheckpoints'),
    listOwnerCollection(uid, 'studySessions'),
    listOwnerCollection(uid, 'reviewLogs'),
    listOwnerCollection(uid, 'mistakes'),
    listOwnerCollection(uid, 'nmtAttempts'),
    listOwnerCollection(uid, 'examAttempts'),
  ]);

  const decks: Deck[] = decksRaw.map((d) => ({
    id: String(d.id),
    title: String(d.title),
    description: typeof d.description === 'string' ? d.description : undefined,
    isNmt: Boolean(d.isNmt),
    nmtTopic: d.nmtTopic as Deck['nmtTopic'],
    defaultTargetLang: d.defaultTargetLang as Deck['defaultTargetLang'],
    createdAt: String(d.createdAtIso),
    updatedAt: String(d.updatedAtIso),
  }));

  const entries: VocabEntry[] = entriesRaw.map((e) => ({
    id: String(e.id),
    deckId: String(e.deckId),
    kind: e.kind as VocabEntry['kind'],
    english: String(e.english),
    englishNormalized: String(e.englishNormalized),
    translations: e.translations as VocabEntry['translations'],
    ipa: e.ipa as VocabEntry['ipa'],
    partOfSpeech: e.partOfSpeech as VocabEntry['partOfSpeech'],
    cefr: e.cefr as VocabEntry['cefr'],
    nmtTopic: e.nmtTopic as VocabEntry['nmtTopic'],
    examples: (e.examples ?? []) as VocabEntry['examples'],
    audio: e.audio as VocabEntry['audio'],
    synonyms: (e.synonyms ?? []) as string[],
    antonyms: (e.antonyms ?? []) as string[],
    collocations: (e.collocations ?? []) as string[],
    notes: typeof e.notes === 'string' ? e.notes : undefined,
    tags: (e.tags ?? []) as string[],
    srs: e.srs as VocabEntry['srs'],
    createdAt: String(e.createdAtIso),
    updatedAt: String(e.updatedAtIso),
  }));

  const dailyProgress: DailyProgress[] = dailyRaw.map((d) => ({
    date: String(d.date),
    reviewedCount: Number(d.reviewedCount ?? 0),
    newLearnedCount: Number(d.newLearnedCount ?? 0),
    correctCount: Number(d.correctCount ?? 0),
    studySeconds: Number(d.studySeconds ?? 0),
  }));

  const courseCompleted: CourseProgress[] = courseUnitsRaw.map((u) => ({
    unitId: String(u.unitId),
    completedAt: String(u.completedAtIso),
  }));

  const courseCheckpoints: CourseCheckpoint[] = checkpointsRaw.map((c) => ({
    unitId: String(c.unitId),
    step: Number(c.step ?? 0),
    updatedAt: String(c.updatedAtIso),
  }));

  const studySessions: StudySession[] = sessionsRaw.map((s) => ({
    id: String(s.id),
    mode: s.mode as StudySession['mode'],
    deckId: typeof s.deckId === 'string' ? s.deckId : undefined,
    startedAt: String(s.startedAtIso),
    endedAt: typeof s.endedAtIso === 'string' ? s.endedAtIso : undefined,
    totalItems: Number(s.totalItems ?? 0),
    completedItems: Number(s.completedItems ?? 0),
    correctItems: Number(s.correctItems ?? 0),
  }));

  const reviewLogs: ReviewLog[] = logsRaw.map((l) => ({
    id: String(l.id),
    entryId: String(l.entryId),
    deckId: String(l.deckId),
    mode: l.mode as ReviewLog['mode'],
    rating: l.rating as ReviewLog['rating'],
    isCorrect: Boolean(l.isCorrect),
    responseTimeMs:
      typeof l.responseTimeMs === 'number' ? l.responseTimeMs : undefined,
    userAnswer: typeof l.userAnswer === 'string' ? l.userAnswer : undefined,
    expectedAnswer:
      typeof l.expectedAnswer === 'string' ? l.expectedAnswer : undefined,
    reviewedAt: String(l.reviewedAtIso),
  }));

  const mistakeRecords: MistakeRecord[] = mistakesRaw.map((m) => ({
    id: String(m.id),
    entryId: String(m.entryId),
    deckId: String(m.deckId),
    mode: m.mode as MistakeRecord['mode'],
    errorCount: Number(m.errorCount ?? 1),
    lastMistakeAt: String(m.lastMistakeAtIso),
    resolved: Boolean(m.resolved),
    resolvedAt: typeof m.resolvedAtIso === 'string' ? m.resolvedAtIso : undefined,
    lastWrongAnswer:
      typeof m.lastWrongAnswer === 'string' ? m.lastWrongAnswer : undefined,
  }));

  const nmtAttempts: NmtAttempt[] = nmtRaw.map((a) => ({
    id: String(a.id),
    mode: a.mode as NmtAttempt['mode'],
    topic: a.topic as NmtAttempt['topic'],
    startedAt: String(a.startedAtIso),
    completedAt: String(a.completedAtIso),
    score: Number(a.score ?? 0),
    maxScore: Number(a.maxScore ?? 1),
    answers: (a.answers ?? []) as NmtAttempt['answers'],
  }));

  const examAttempts: OfficialAttempt[] = examsRaw.map((a) => ({
    id: String(a.id),
    examId: String(a.examId),
    startedAt: String(a.startedAtIso),
    completedAt: String(a.completedAtIso),
    score: Number(a.score ?? 0),
    total: Number(a.total ?? 1),
  }));

  const rawPlan = (profileData?.coursePlan ?? {}) as Partial<CoursePlan>;
  const coursePlan: CoursePlan = {
    id: 'current',
    startLevel: rawPlan.startLevel ?? 'A1',
    targetLevel: rawPlan.targetLevel ?? 'C2',
    goal: rawPlan.goal ?? 'balanced',
  };

  const settings: UserSettings = {
    ...DEFAULT_USER_SETTINGS,
    uiLanguage: (profileData?.uiLanguage as UserSettings['uiLanguage']) ?? 'ru',
    translationLanguage:
      (profileData?.translationLanguage as UserSettings['translationLanguage']) ?? 'both',
    accent: (profileData?.accent as UserSettings['accent']) ?? 'uk',
    theme: (profileData?.theme as UserSettings['theme']) ?? 'system',
    autoPlayAudio: Boolean(profileData?.autoPlayAudio),
    showIpa: profileData?.showIpa !== false,
    showExamplesOnFront: Boolean(profileData?.showExamplesOnFront),
    dailyGoals: (profileData?.dailyGoals as UserSettings['dailyGoals']) ?? DEFAULT_USER_SETTINGS.dailyGoals,
    reminders: (profileData?.reminders as UserSettings['reminders']) ?? DEFAULT_USER_SETTINGS.reminders,
    lastBackupAt:
      typeof profileData?.lastBackupAt === 'string' ? profileData.lastBackupAt : undefined,
    updatedAt: String(profileData?.clientUpdatedAt ?? new Date(0).toISOString()),
  };

  const rawStreak = (profileData?.streak ?? {}) as Partial<StreakState>;
  const streak: StreakState = {
    currentStreak: Number(rawStreak.currentStreak ?? 0),
    longestStreak: Number(rawStreak.longestStreak ?? 0),
    lastActiveDate: rawStreak.lastActiveDate,
    updatedAtIso: String(rawStreak.updatedAtIso ?? new Date().toISOString()),
  };

  return {
    exists: true,
    snapshot: {
      displayName: String(profileData?.displayName ?? ''),
      decks,
      entries,
      reviewLogs,
      studySessions,
      mistakeRecords,
      nmtAttempts,
      dailyProgress,
      courseCompleted,
      courseCheckpoints,
      examAttempts,
      coursePlan,
      settings,
      streak,
    },
  };
}

interface PendingWrite {
  path: string;
  id: string;
  data: Record<string, unknown>;
  preserveCreatedAt: boolean;
}

async function commitWritesInChunks(writes: PendingWrite[]): Promise<void> {
  for (let i = 0; i < writes.length; i += BATCH_LIMIT) {
    const chunk = writes.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const item of chunk) {
      const ref = doc(db, item.path, item.id);
      if (item.preserveCreatedAt) {
        const existing = await getDoc(ref);
        if (existing.exists()) {
          // Immutable history docs (reviewLogs/nmtAttempts/examAttempts) cannot be updated
          if (
            item.path.endsWith('/reviewLogs') ||
            item.path.endsWith('/nmtAttempts') ||
            item.path.endsWith('/examAttempts')
          ) {
            continue;
          }
          batch.update(ref, {
            ...item.data,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ...item.data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        batch.set(ref, {
          ...item.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, chunk[0]?.path ?? 'users');
    }
  }
}

export async function pushSnapshotToCloud(
  user: User,
  snap: UserDataSnapshot
): Promise<void> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);

  // 1. Write root profile first so parent exists for subcollection rules
  const profilePayload = stripUndefined({
    ownerId: uid,
    displayName: clampStr(snap.displayName || user.displayName || '', 80),
    uiLanguage: snap.settings.uiLanguage,
    translationLanguage: snap.settings.translationLanguage,
    accent: snap.settings.accent,
    theme: snap.settings.theme,
    autoPlayAudio: Boolean(snap.settings.autoPlayAudio),
    showIpa: Boolean(snap.settings.showIpa),
    showExamplesOnFront: Boolean(snap.settings.showExamplesOnFront),
    dailyGoals: {
      dailyReviewTarget: Math.min(500, Math.max(1, Math.round(snap.settings.dailyGoals.dailyReviewTarget))),
      dailyNewWordsTarget: Math.min(200, Math.max(0, Math.round(snap.settings.dailyGoals.dailyNewWordsTarget))),
      dailyMinutesTarget: Math.min(240, Math.max(1, Math.round(snap.settings.dailyGoals.dailyMinutesTarget))),
    },
    reminders: stripUndefined({
      enabled: Boolean(snap.settings.reminders.enabled),
      timeLocal: snap.settings.reminders.timeLocal,
      daysOfWeek: snap.settings.reminders.daysOfWeek.slice(0, 7),
      lastNotifiedDate: snap.settings.reminders.lastNotifiedDate,
      goalCompletedEnabled: snap.settings.reminders.goalCompletedEnabled,
      streakRiskEnabled: snap.settings.reminders.streakRiskEnabled,
      streakRiskTimeLocal: snap.settings.reminders.streakRiskTimeLocal,
      streakRecordEnabled: snap.settings.reminders.streakRecordEnabled,
      lastNotifiedByType: snap.settings.reminders.lastNotifiedByType,
    }),
    streak: stripUndefined({
      currentStreak: Math.max(0, Math.round(snap.streak.currentStreak)),
      longestStreak: Math.max(0, Math.round(snap.streak.longestStreak)),
      lastActiveDate: snap.streak.lastActiveDate,
      updatedAtIso: snap.streak.updatedAtIso,
    }),
    coursePlan: {
      startLevel: snap.coursePlan.startLevel,
      targetLevel: snap.coursePlan.targetLevel,
      goal: snap.coursePlan.goal,
    },
    lastBackupAt: snap.settings.lastBackupAt,
    clientUpdatedAt: snap.settings.updatedAt,
  });

  try {
    const existingProfile = await getDoc(userRef);
    if (existingProfile.exists()) {
      await setDoc(
        userRef,
        {
          ...profilePayload,
          createdAt: existingProfile.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
    } else {
      await setDoc(userRef, {
        ...profilePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }

  // 2. Write isolated PII doc
  const privateRef = doc(db, `users/${uid}/private`, 'info');
  const privatePayload = {
    ownerId: uid,
    email: clampStr(user.email ?? '', 254),
    providerIds: user.providerData.map((p) => p.providerId).slice(0, 10),
  };
  try {
    const existingPrivate = await getDoc(privateRef);
    if (existingPrivate.exists()) {
      await setDoc(privateRef, {
        ...privatePayload,
        createdAt: existingPrivate.data().createdAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(privateRef, {
        ...privatePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
  }

  // 3. Collect subcollection writes
  const writes: PendingWrite[] = [];
  for (const d of snap.decks) {
    const id = safeId(d.id);
    writes.push({
      path: `users/${uid}/decks`,
      id,
      preserveCreatedAt: true,
      data: stripUndefined({
        ownerId: uid,
        id,
        title: clampStr(d.title, 160),
        description: d.description !== undefined ? clampStr(d.description, 1000) : undefined,
        isNmt: Boolean(d.isNmt),
        nmtTopic: d.nmtTopic,
        defaultTargetLang: d.defaultTargetLang,
        createdAtIso: d.createdAt,
        updatedAtIso: d.updatedAt,
      }),
    });
  }

  for (const e of snap.entries) {
    const id = safeId(e.id);
    writes.push({
      path: `users/${uid}/entries`,
      id,
      preserveCreatedAt: true,
      data: stripUndefined({
        ownerId: uid,
        id,
        deckId: safeId(e.deckId),
        kind: e.kind,
        english: clampStr(e.english, 500),
        englishNormalized: clampStr(e.englishNormalized, 500),
        translations: {
          ru: e.translations.ru.slice(0, 20),
          uk: e.translations.uk.slice(0, 20),
        },
        ipa: stripUndefined({
          uk: e.ipa.uk ? clampStr(e.ipa.uk, 160) : undefined,
          us: e.ipa.us ? clampStr(e.ipa.us, 160) : undefined,
          general: e.ipa.general ? clampStr(e.ipa.general, 160) : undefined,
        }),
        partOfSpeech: clampStr(e.partOfSpeech, 40),
        cefr: e.cefr,
        nmtTopic: e.nmtTopic,
        examples: e.examples.slice(0, 20),
        audio: e.audio
          ? stripUndefined({ ukUrl: e.audio.ukUrl, usUrl: e.audio.usUrl })
          : undefined,
        synonyms: e.synonyms.slice(0, 25),
        antonyms: e.antonyms.slice(0, 25),
        collocations: e.collocations.slice(0, 25),
        notes: e.notes !== undefined ? clampStr(e.notes, 2000) : undefined,
        tags: e.tags.slice(0, 30),
        srs: stripUndefined({
          status: e.srs.status,
          easeFactor: e.srs.easeFactor,
          intervalDays: e.srs.intervalDays,
          repetitions: Math.round(e.srs.repetitions),
          lapses: Math.round(e.srs.lapses),
          dueAt: e.srs.dueAt,
          lastReviewedAt: e.srs.lastReviewedAt,
        }),
        createdAtIso: e.createdAt,
        updatedAtIso: e.updatedAt,
      }),
    });
  }

  for (const d of snap.dailyProgress) {
    writes.push({
      path: `users/${uid}/dailyProgress`,
      id: d.date,
      preserveCreatedAt: true,
      data: {
        ownerId: uid,
        date: d.date,
        reviewedCount: Math.max(0, Math.round(d.reviewedCount)),
        newLearnedCount: Math.max(0, Math.round(d.newLearnedCount)),
        correctCount: Math.max(0, Math.round(d.correctCount)),
        studySeconds: Math.min(86400, Math.max(0, Math.round(d.studySeconds))),
      },
    });
  }

  for (const u of snap.courseCompleted) {
    const unitId = safeId(u.unitId);
    writes.push({
      path: `users/${uid}/courseUnits`,
      id: unitId,
      preserveCreatedAt: true,
      data: {
        ownerId: uid,
        unitId,
        completedAtIso: u.completedAt,
      },
    });
  }

  for (const cp of snap.courseCheckpoints) {
    const unitId = safeId(cp.unitId);
    writes.push({
      path: `users/${uid}/courseCheckpoints`,
      id: unitId,
      preserveCreatedAt: true,
      data: {
        ownerId: uid,
        unitId,
        step: Math.min(500, Math.max(0, Math.round(cp.step))),
        updatedAtIso: cp.updatedAt,
      },
    });
  }

  for (const s of snap.studySessions) {
    const id = safeId(s.id);
    writes.push({
      path: `users/${uid}/studySessions`,
      id,
      preserveCreatedAt: true,
      data: stripUndefined({
        ownerId: uid,
        id,
        mode: clampStr(s.mode, 48),
        deckId: s.deckId ? safeId(s.deckId) : undefined,
        startedAtIso: s.startedAt,
        endedAtIso: s.endedAt,
        totalItems: Math.max(0, Math.round(s.totalItems)),
        completedItems: Math.max(0, Math.round(s.completedItems)),
        correctItems: Math.max(0, Math.round(s.correctItems)),
      }),
    });
  }

  // Keep most recent 400 review logs to stay well within free-tier write quotas
  const recentLogs = [...snap.reviewLogs]
    .sort((a, b) => Date.parse(b.reviewedAt) - Date.parse(a.reviewedAt))
    .slice(0, 400);
  for (const l of recentLogs) {
    const id = safeId(l.id);
    writes.push({
      path: `users/${uid}/reviewLogs`,
      id,
      preserveCreatedAt: true,
      data: stripUndefined({
        ownerId: uid,
        id,
        entryId: safeId(l.entryId),
        deckId: safeId(l.deckId),
        mode: clampStr(l.mode, 48),
        rating: l.rating,
        isCorrect: Boolean(l.isCorrect),
        responseTimeMs:
          l.responseTimeMs !== undefined
            ? Math.min(3600000, Math.max(0, Math.round(l.responseTimeMs)))
            : undefined,
        userAnswer: l.userAnswer !== undefined ? clampStr(l.userAnswer, 500) : undefined,
        expectedAnswer:
          l.expectedAnswer !== undefined ? clampStr(l.expectedAnswer, 500) : undefined,
        reviewedAtIso: l.reviewedAt,
      }),
    });
  }

  for (const m of snap.mistakeRecords) {
    const id = safeId(m.id);
    writes.push({
      path: `users/${uid}/mistakes`,
      id,
      preserveCreatedAt: true,
      data: stripUndefined({
        ownerId: uid,
        id,
        entryId: safeId(m.entryId),
        deckId: safeId(m.deckId),
        mode: clampStr(m.mode, 48),
        errorCount: Math.max(1, Math.round(m.errorCount)),
        lastMistakeAtIso: m.lastMistakeAt,
        resolved: Boolean(m.resolved),
        resolvedAtIso: m.resolvedAt,
        lastWrongAnswer:
          m.lastWrongAnswer !== undefined ? clampStr(m.lastWrongAnswer, 500) : undefined,
      }),
    });
  }

  for (const a of snap.nmtAttempts) {
    const id = safeId(a.id);
    writes.push({
      path: `users/${uid}/nmtAttempts`,
      id,
      preserveCreatedAt: true,
      data: stripUndefined({
        ownerId: uid,
        id,
        mode: a.mode,
        topic: a.topic,
        startedAtIso: a.startedAt,
        completedAtIso: a.completedAt,
        score: Math.max(0, Math.round(a.score)),
        maxScore: Math.max(1, Math.round(a.maxScore)),
        answers: a.answers.slice(0, 100),
      }),
    });
  }

  for (const a of snap.examAttempts) {
    const id = safeId(a.id);
    writes.push({
      path: `users/${uid}/examAttempts`,
      id,
      preserveCreatedAt: true,
      data: {
        ownerId: uid,
        id,
        examId: safeId(a.examId),
        startedAtIso: a.startedAt,
        completedAtIso: a.completedAt,
        score: Math.max(0, Math.round(a.score)),
        total: Math.max(1, Math.round(a.total)),
      },
    });
  }

  await commitWritesInChunks(writes);
}
