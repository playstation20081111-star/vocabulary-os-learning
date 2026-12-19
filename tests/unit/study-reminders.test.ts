import { describe, expect, it } from 'vitest';
import {
  STUDY_REMINDER_VARIANTS,
  getStudyReminderMessage,
  getStudyReminderMessageByIndex,
} from '../../src/core/study-reminders';

describe('rotating study reminder messages', () => {
  it('has 50 distinct messages in each supported interface language', () => {
    for (const language of ['en', 'ru', 'uk'] as const) {
      const messages = Array.from({ length: STUDY_REMINDER_VARIANTS }, (_, index) =>
        getStudyReminderMessageByIndex(language, index)
      );
      expect(new Set(messages).size).toBe(50);
      expect(messages.every((message) => message.length > 30)).toBe(true);
    }
  });

  it('wraps only after all 50 options have been used', () => {
    expect(getStudyReminderMessageByIndex('en', 49)).not.toBe(getStudyReminderMessageByIndex('en', 0));
    expect(getStudyReminderMessageByIndex('en', 50)).toBe(getStudyReminderMessageByIndex('en', 0));
    expect(getStudyReminderMessageByIndex('ru', -1)).toBe(getStudyReminderMessageByIndex('ru', 49));
  });

  it('uses a stable, date-based message for each local calendar day', () => {
    const today = new Date(2026, 4, 17, 9, 30);
    const tomorrow = new Date(2026, 4, 18, 9, 30);
    expect(getStudyReminderMessage('ru', today)).toBe(getStudyReminderMessage('ru', today));
    expect(getStudyReminderMessage('ru', today)).not.toBe(getStudyReminderMessage('ru', tomorrow));
  });

  it('rejects invalid dates and non-finite indexes', () => {
    expect(() => getStudyReminderMessage('en', new Date(Number.NaN))).toThrow(RangeError);
    expect(() => getStudyReminderMessageByIndex('en', Number.NaN)).toThrow(RangeError);
  });
});
