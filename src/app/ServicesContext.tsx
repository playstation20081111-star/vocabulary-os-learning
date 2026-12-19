import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { StudyMode, UserSettings } from '@contracts/models';
import type { AppServices } from '@contracts/services';
import {
  createAppServices,
  loadCachedSettings,
  saveCachedSettings,
} from './services';
import { usePwaStatus, type PwaStatus } from '@pwa/register';
import { getLocalDateKey, isReminderDueNow } from '@pwa/reminders';
import { getStudyReminderMessage } from '@core/study-reminders';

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
}

const AppContext = createContext<AppContextValue | null>(null);

function applyThemeToDocument(theme: UserSettings['theme']): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'system') {
    const prefersDark =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = prefersDark ? 'dark' : 'light';
  } else {
    root.dataset.theme = theme;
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

  const services = useMemo(() => createAppServices(), []);
  const pwa = usePwaStatus();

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
            ? { ...prev.reminders, ...patch.reminders }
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

  useEffect(() => {
    if (!storageReady) return;
    const checkReminder = () => {
      if (isReminderDueNow(settings.reminders, new Date())) {
        setReminderBannerActive(true);
        const message = getStudyReminderMessage(settings.uiLanguage, new Date());
        setReminderMessage(message);
        const todayIso = getLocalDateKey(new Date());
        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification('AURA ENGLISH', {
              body: message,
              icon: '/pwa-192x192.png',
            });
          } catch {
            // Some iOS standalone contexts require SW notification or fall back to in-app banner
          }
        }
        updateSettings({
          reminders: { ...settings.reminders, lastNotifiedDate: todayIso },
        });
      }
    };
    checkReminder();
    const timer = window.setInterval(checkReminder, 60_000);
    return () => window.clearInterval(timer);
  }, [storageReady, settings.reminders, settings.uiLanguage, updateSettings]);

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
