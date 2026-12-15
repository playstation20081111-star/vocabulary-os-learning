import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { UserSettings } from '@contracts/models';
import type { AppServices } from '@contracts/services';
import { createAppServices, loadCachedSettings, saveCachedSettings } from './services';
import { usePwaStatus, type PwaStatus } from '@pwa/register';

export type AppRoute =
  | 'dashboard'
  | 'library'
  | 'study'
  | 'nmt'
  | 'import-export'
  | 'stats'
  | 'settings';

interface AppContextValue {
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  services: AppServices;
  settings: UserSettings;
  updateSettings: (patch: Partial<UserSettings>) => void;
  pwa: PwaStatus;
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
  const services = useMemo(() => createAppServices(), []);
  const pwa = usePwaStatus();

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
        if (services.storage) {
          void services.storage.saveSettings(next);
        }
        return next;
      });
    },
    [services.storage]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      setRoute,
      services,
      settings,
      updateSettings,
      pwa,
    }),
    [route, services, settings, updateSettings, pwa]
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
