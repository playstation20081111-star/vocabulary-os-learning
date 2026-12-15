import type { CoreServices } from './core';
import type { IImportExportService } from './import-export';
import type { IVocabularyStorage } from './storage';

export interface ModuleAvailability {
  core: boolean;
  storage: boolean;
  importExport: boolean;
}

export interface AppServices {
  availability: ModuleAvailability;
  storage: IVocabularyStorage | null;
  core: CoreServices | null;
  importExport: IImportExportService | null;
}
