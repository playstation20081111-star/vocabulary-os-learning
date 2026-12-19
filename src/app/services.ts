import type { AppServices } from '@contracts/services';
import {
  DEFAULT_USER_SETTINGS,
  UserSettingsSchema,
  type UserSettings,
} from '@contracts/models';
import { createCoreServices } from '@core/index';
import { createImportExportService } from '@import-export/index';
import { createVocabularyStorage } from '@storage/index';

const SETTINGS_CACHE_KEY = 'vocabulary_os_settings_v1';
const INITIAL_USER_SETTINGS: UserSettings = {
  ...DEFAULT_USER_SETTINGS,
  uiLanguage: 'en',
  theme: 'dark',
};

/**
 * Composition root for Vocabulary OS.
 * Stage C: wires Core, IndexedDB Storage (Dexie), and Import/Export services.
 */
export function createAppServices(): AppServices {
  const storage = createVocabularyStorage();
  const core = createCoreServices();
  const importExport = createImportExportService();

  return {
    availability: {
      core: true,
      storage: true,
      importExport: true,
    },
    storage,
    core,
    importExport,
  };
}

export function loadCachedSettings(): UserSettings {
  if (typeof window === 'undefined') {
    return INITIAL_USER_SETTINGS;
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_CACHE_KEY);
    if (!raw) return INITIAL_USER_SETTINGS;
    const parsed = UserSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : INITIAL_USER_SETTINGS;
  } catch {
    return INITIAL_USER_SETTINGS;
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
