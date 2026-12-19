import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  NotificationEventType,
  StudyMode,
  UserSettings,
} from '@contracts/models';
import type { AppServices } from '@contracts/services';
import {
  createAppServices,
  loadCachedSettings,
  saveCachedSettings,
} from './services';
import {
  listCompletedCourseUnits,
  listOfficialAttempts,
} from './course-progress';
import {
  computeDailyGoalStatus,
  computeStreakSummary,
  toLocalDateKey,
  type DailyGoalStatus,
  type StreakSummary,
} from '@core/streak';
import { usePwaStatus, type PwaStatus } from '@pwa/register';
import {
  isReminderDueNow,
  isStreakRiskDueNow,
  markNotificationSent,
  shouldNotifyGoalCompleted,
  shouldNotifyNewStreakRecord,
  showBrowserNotificationIfPermitted,
} from '@pwa/reminders';
import { getStudyReminderMessage } from '@core/study-reminders';
import { getPlatformCopy } from '@ui/i18n/platform-copy';

export type AppRoute =
  | 'dashboard'
  | 'course'
  | 'textbook'
  | 'library'
  | 'study'
  | 'nmt'
  | 'import-export'
  | 'stats'
  | 'account'
  | 'settings';

export interface AppNotificationItem {
  id: string;
  type: NotificationEventType;
  title: string;
  body: string;
  actionRoute?: AppRoute;
}

interface AppContextValue {
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  services: AppServices;
  storageReady: boolean;
  storageInitializationFailed: boolean;
  retryStorageInitialization: () => void;
  dataVersion: number;
  refreshData: () => void;
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => void;
  pwa: PwaStatus;
  requestedStudyMode: StudyMode | null;
  setRequestedStudyMode: (mode: StudyMode | null) => void;
  selectedGrammarLessonId: string | null;
  setSelectedGrammarLessonId: (id: string | null) => void;
  selectedCourseUnitId: string | null;
  setSelectedCourseUnitId: (id: string | null) => void;
  reminderBannerActive: boolean;
  reminderMessage: string | null;
  dismissReminderBanner: () => void;
  streak: StreakSummary;
  goalStatus: DailyGoalStatus;
  notifications: AppNotificationItem[];
  dismissNotification: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);
const LONGEST_STREAK_CACHE_KEY = 'vocabulary-os.longest-streak.v1';

function loadCachedLongestStreak(): number {
  try {
    const raw = window.localStorage.getItem(LONGEST_STREAK_CACHE_KEY);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
  } catch {
    return 0;
  }
}

function saveCachedLongestStreak(val: number): void {
  try {
    window.localStorage.setItem(LONGEST_STREAK_CACHE_KEY, String(Math.max(0, Math.round(val))));
  } catch {
    // ignore storage errors
  }
}

function applyThemeToDocument(theme: UserSettings['theme']): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const resolved =
    theme === 'system'
      ? typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : theme;
  root.dataset.theme = resolved;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#080a0f' : '#f2f4f8');
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [settings, setSettings] = useState<UserSettings>(() => loadCachedSettings());
  const [storageReady, setStorageReady] = useState(false);
  const [storageInitializationFailed, setStorageInitializationFailed] = useState(false);
  const [storageInitAttempt, setStorageInitAttempt] = useState(0);
  const [dataVersion, setDataVersion] = useState(0);
  const [requestedStudyMode, setRequestedStudyMode] = useState<StudyMode | null>(null);
  const [reminderBannerActive, setReminderBannerActive] = useState(false);
  const [reminderMessage, setReminderMessage] = useState<string | null>(null);
  const [selectedGrammarLessonId, setSelectedGrammarLessonId] = useState<string | null>(null);
  const [selectedCourseUnitId, setSelectedCourseUnitId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotificationItem[]>([]);

  const prevLongestRef = useRef<number>(loadCachedLongestStreak());
  const services = useMemo(() => createAppServices(), []);
  const pwa = usePwaStatus();

  const [streak, setStreak] = useState<StreakSummary>(() =>
    computeStreakSummary({
      dailyProgress: [],
      storedLongestStreak: prevLongestRef.current,
    })
  );
  const [goalStatus, setGoalStatus] = useState<DailyGoalStatus>(() =>
    computeDailyGoalStatus(null, settings.dailyGoals)
  );

  const refreshData = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const retryStorageInitialization = useCallback(() => {
    setStorageReady(false);
    setStorageInitializationFailed(false);
    setStorageInitAttempt((attempt) => attempt + 1);
  }, []);

  useEffect(() => {
    let active = true;
    async function initStorage() {
      if (!services.storage) {
        setStorageReady(true);
        return;
      }
      try {
        await services.storage.initialize();
        const storedSettings = await services.storage.getSettings();
        if (!active) return;
        const cached = loadCachedSettings();
        const chosen =
          Date.parse(storedSettings.updatedAt) > Date.parse(cached.updatedAt)
            ? storedSettings
            : cached;
        if (chosen !== storedSettings) {
          await services.storage.saveSettings(chosen);
        }
        saveCachedSettings(chosen);
        setSettings(chosen);
        if (active) {
          setStorageReady(true);
          setStorageInitializationFailed(false);
          setDataVersion((v) => v + 1);
        }
      } catch {
        if (active) {
          setStorageReady(false);
          setStorageInitializationFailed(true);
        }
      }
    }
    void initStorage();
    return () => {
      active = false;
    };
  }, [services.storage, storageInitAttempt]);

  useEffect(() => {
    applyThemeToDocument(settings.theme);
    document.documentElement.lang = settings.uiLanguage;
  }, [settings.theme, settings.uiLanguage]);

  useEffect(() => {
    if (settings.theme !== 'system' || typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeToDocument('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings.theme]);

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      setSettings((prev) => {
        const next: UserSettings = {
          ...prev,
          ...patch,
          dailyGoals: patch.dailyGoals
            ? { ...prev.dailyGoals, ...patch.dailyGoals }
            : prev.dailyGoals,
          reminders: patch.reminders
            ? {
                ...prev.reminders,
                ...patch.reminders,
                lastNotifiedByType: patch.reminders.lastNotifiedByType
                  ? {
                      ...prev.reminders.lastNotifiedByType,
                      ...patch.reminders.lastNotifiedByType,
                    }
                  : prev.reminders.lastNotifiedByType,
              }
            : prev.reminders,
          updatedAt: new Date().toISOString(),
        };
        saveCachedSettings(next);
        if (services.storage && storageReady) {
          void services.storage.saveSettings(next);
        }
        return next;
      });
    },
    [services.storage, storageReady]
  );

  const enqueueNotification = useCallback((item: AppNotificationItem) => {
    setNotifications((prev) =>
      prev.some((n) => n.type === item.type) ? prev : [...prev.slice(-2), item]
    );
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Recompute real streak and daily goals from IndexedDB on dataVersion/settings changes
  useEffect(() => {
    if (!storageReady || !services.storage) return;
    let active = true;
    async function computeProgress() {
      const storage = services.storage;
      if (!storage) return;
      try {
        const [dailyProgress, studySessions, nmtAttempts, courseCompleted, examAttempts] =
          await Promise.all([
            storage.listDailyProgress(),
            storage.listStudySessions(),
            storage.listNmtAttempts(),
            listCompletedCourseUnits(),
            listOfficialAttempts(),
          ]);
        if (!active) return;
        const now = new Date();
        const prevLongest = prevLongestRef.current;
        const nextStreak = computeStreakSummary({
          dailyProgress,
          courseCompleted,
          studySessions,
          nmtAttempts,
          examAttempts,
          storedLongestStreak: prevLongest,
          now,
        });
        const todayKey = toLocalDateKey(now);
        const todayRow = dailyProgress.find((d) => d.date === todayKey) ?? null;
        const nextGoal = computeDailyGoalStatus(todayRow, settings.dailyGoals);

        setStreak(nextStreak);
        setGoalStatus(nextGoal);

        const copy = getPlatformCopy(settings.uiLanguage);
        let nextReminders = settings.reminders;
        let changedReminders = false;

        if (shouldNotifyGoalCompleted(nextReminders, nextGoal.isGoalMet, now)) {
          nextReminders = markNotificationSent(nextReminders, 'goalCompleted', now);
          changedReminders = true;
          enqueueNotification({
            id: `goal-${todayKey}`,
            type: 'goalCompleted',
            title: copy.notifications.goalCompletedBannerTitle,
            body: copy.notifications.goalCompletedBannerBody,
            actionRoute: 'stats',
          });
          showBrowserNotificationIfPermitted(
            copy.notifications.goalCompletedBannerTitle,
            copy.notifications.goalCompletedBannerBody,
            `aura-goal-${todayKey}`
          );
        }

        if (
          shouldNotifyNewStreakRecord(
            nextReminders,
            nextStreak.currentStreak,
            prevLongest,
            now
          )
        ) {
          nextReminders = markNotificationSent(nextReminders, 'streakRecord', now);
          changedReminders = true;
          enqueueNotification({
            id: `record-${todayKey}`,
            type: 'streakRecord',
            title: `${copy.notifications.streakRecordBannerTitle} (${nextStreak.currentStreak} ${copy.streak.daysShort})`,
            body: copy.notifications.streakRecordBannerBody,
            actionRoute: 'stats',
          });
          showBrowserNotificationIfPermitted(
            `${copy.notifications.streakRecordBannerTitle} (${nextStreak.currentStreak} ${copy.streak.daysShort})`,
            copy.notifications.streakRecordBannerBody,
            `aura-record-${todayKey}`
          );
        }

        if (nextStreak.longestStreak > prevLongest) {
          prevLongestRef.current = nextStreak.longestStreak;
          saveCachedLongestStreak(nextStreak.longestStreak);
        }

        if (changedReminders) {
          updateSettings({ reminders: nextReminders });
        }
      } catch {
        // Keep previous deterministic values on transient DB read error
      }
    }
    void computeProgress();
    return () => {
      active = false;
    };
  }, [storageReady, services.storage, dataVersion, settings.dailyGoals, settings.reminders, settings.uiLanguage, enqueueNotification, updateSettings]);

  // Periodic check for time-based reminders (daily study + streak-at-risk evening alert)
  useEffect(() => {
    if (!storageReady) return;
    const checkReminders = () => {
      const now = new Date();
      const todayKey = toLocalDateKey(now);
      const copy = getPlatformCopy(settings.uiLanguage);
      let nextReminders = settings.reminders;
      let changed = false;

      if (isReminderDueNow(nextReminders, now)) {
        const message = getStudyReminderMessage(settings.uiLanguage, now);
        setReminderBannerActive(true);
        setReminderMessage(message);
        showBrowserNotificationIfPermitted('AURA ENGLISH', message, `aura-daily-${todayKey}`);
        nextReminders = markNotificationSent(nextReminders, 'daily', now);
        changed = true;
      }

      if (
        isStreakRiskDueNow(
          nextReminders,
          streak.currentStreak,
          streak.isActiveToday,
          now
        )
      ) {
        enqueueNotification({
          id: `risk-${todayKey}`,
          type: 'streakRisk',
          title: `${copy.notifications.streakRiskBannerTitle} (${streak.currentStreak} ${copy.streak.daysShort})`,
          body: copy.notifications.streakRiskBannerBody,
          actionRoute: 'study',
        });
        showBrowserNotificationIfPermitted(
          `${copy.notifications.streakRiskBannerTitle} (${streak.currentStreak} ${copy.streak.daysShort})`,
          copy.notifications.streakRiskBannerBody,
          `aura-risk-${todayKey}`
        );
        nextReminders = markNotificationSent(nextReminders, 'streakRisk', now);
        changed = true;
      }

      if (changed) {
        updateSettings({ reminders: nextReminders });
      }
    };
    checkReminders();
    const timer = window.setInterval(checkReminders, 60_000);
    return () => window.clearInterval(timer);
  }, [storageReady, settings.reminders, settings.uiLanguage, streak.currentStreak, streak.isActiveToday, enqueueNotification, updateSettings]);

  const dismissReminderBanner = useCallback(() => {
    setReminderBannerActive(false);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      setRoute,
      services,
      storageReady,
      storageInitializationFailed,
      retryStorageInitialization,
      dataVersion,
      refreshData,
      settings,
      updateSettings,
      pwa,
      requestedStudyMode,
      setRequestedStudyMode,
      selectedGrammarLessonId,
      setSelectedGrammarLessonId,
      selectedCourseUnitId,
      setSelectedCourseUnitId,
      reminderBannerActive,
      reminderMessage,
      dismissReminderBanner,
      streak,
      goalStatus,
      notifications,
      dismissNotification,
    }),
    [
      route,
      services,
      storageReady,
      storageInitializationFailed,
      retryStorageInitialization,
      dataVersion,
      refreshData,
      settings,
      updateSettings,
      pwa,
      requestedStudyMode,
      selectedGrammarLessonId,
      selectedCourseUnitId,
      reminderBannerActive,
      reminderMessage,
      dismissReminderBanner,
      streak,
      goalStatus,
      notifications,
      dismissNotification,
    ]
  );

  return React.createElement(AppContext.Provider, { value }, children);
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
