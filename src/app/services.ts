import type { AppServices } from '@contracts/services';
import {
  DEFAULT_USER_SETTINGS,
  UserSettingsSchema,
  type UserSettings,
} from '@contracts/models';

const SETTINGS_CACHE_KEY = 'vocabulary_os_settings_v1';

/**
 * Composition root for Vocabulary OS.
 * Stage A: domain modules (core, storage, importExport) await Stage B by Codex
 * and will be wired here in Stage C without changing UI contracts.
 */
export function createAppServices(): AppServices {
  return {
    availability: {
      core: false,
      storage: false,
      importExport: false,
    },
    storage: null,
    core: null,
    importExport: null,
  };
}

export function loadCachedSettings(): UserSettings {
  if (typeof window === 'undefined') {
    return DEFAULT_USER_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_CACHE_KEY);
    if (!raw) return DEFAULT_USER_SETTINGS;
    const parsed = UserSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_USER_SETTINGS;
  } catch {
    return DEFAULT_USER_SETTINGS;
  }
}

export function saveCachedSettings(settings: UserSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in localStorage preference cache
  }
}
