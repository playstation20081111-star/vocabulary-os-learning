import type { IVocabularyStorage } from '@contracts/storage';
import type { UiLanguage } from '@contracts/models';
import {
  buildStarterPackRecords,
  type StarterPackId,
} from '@core/starter-packs';

export const ONBOARDING_DONE_KEY = 'aura.onboarding.completed.v1';

export function hasCompletedOnboarding(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(): void {
  try {
    window.localStorage.setItem(ONBOARDING_DONE_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export async function installStarterPacks(
  storage: IVocabularyStorage,
  packIds: StarterPackId[],
  language: UiLanguage
): Promise<{ installedDecks: number; insertedEntries: number; updatedEntries: number }> {
  const nowIso = new Date().toISOString();
  let insertedEntries = 0;
  let updatedEntries = 0;
  let installedDecks = 0;

  for (const packId of packIds) {
    const { deck, entries } = buildStarterPackRecords(packId, language, nowIso);
    const existingDeck = await storage.getDeck(deck.id);
    if (!existingDeck) {
      await storage.saveDeck(deck);
      installedDecks += 1;
    }
    const result = await storage.bulkUpsertEntries(entries);
    insertedEntries += result.insertedCount;
    updatedEntries += result.updatedCount;
  }

  return { installedDecks, insertedEntries, updatedEntries };
}
