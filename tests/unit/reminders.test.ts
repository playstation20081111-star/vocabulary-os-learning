import { describe, expect, it } from 'vitest';
import { getLocalDateKey, isReminderDueNow } from '../../src/pwa/reminders';

describe('local reminder dates', () => {
  it('uses the device local calendar date consistently', () => {
    const now = new Date(2026, 0, 1, 20, 0, 0);
    const expected = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    expect(getLocalDateKey(now)).toBe(expected);
    expect(isReminderDueNow({ enabled: true, timeLocal: '19:00', daysOfWeek: [now.getDay()], lastNotifiedDate: expected }, now)).toBe(false);
    expect(isReminderDueNow({ enabled: true, timeLocal: '19:00', daysOfWeek: [now.getDay()] }, now)).toBe(true);
  });

  it('does not fire on a day that is not selected or before the scheduled time', () => {
    const now = new Date(2026, 0, 1, 18, 59, 0);
    expect(isReminderDueNow({ enabled: true, timeLocal: '19:00', daysOfWeek: [now.getDay()] }, now)).toBe(false);
    expect(isReminderDueNow({ enabled: true, timeLocal: '18:00', daysOfWeek: [(now.getDay() + 1) % 7] }, now)).toBe(false);
  });
});
