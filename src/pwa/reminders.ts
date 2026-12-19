import type { NotificationEventType, ReminderSettings } from '@contracts/models';

export type BrowserNotificationSupport =
  | 'unsupported'
  | 'default'
  | 'granted'
  | 'denied';

export function getNotificationPermissionState(): BrowserNotificationSupport {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserNotificationSupport> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseTimeMinutes(hhmm: string | undefined, fallback: string): number | null {
  const raw = hhmm ?? fallback;
  const [hhStr, mmStr] = raw.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return null;
  return hh * 60 + mm;
}

export function wasNotifiedToday(
  reminders: ReminderSettings,
  type: NotificationEventType,
  now: Date = new Date()
): boolean {
  const todayKey = getLocalDateKey(now);
  if (type === 'daily' && reminders.lastNotifiedDate === todayKey) return true;
  return reminders.lastNotifiedByType?.[type] === todayKey;
}

export function markNotificationSent(
  reminders: ReminderSettings,
  type: NotificationEventType,
  now: Date = new Date()
): ReminderSettings {
  const todayKey = getLocalDateKey(now);
  return {
    ...reminders,
    lastNotifiedDate: type === 'daily' ? todayKey : reminders.lastNotifiedDate,
    lastNotifiedByType: {
      ...reminders.lastNotifiedByType,
      [type]: todayKey,
    },
  };
}

export function isReminderDueNow(
  reminders: ReminderSettings,
  now: Date = new Date()
): boolean {
  if (!reminders.enabled) return false;
  const day = now.getDay(); // 0 = Sun .. 6 = Sat
  if (!reminders.daysOfWeek.includes(day)) return false;

  const targetMinutes = parseTimeMinutes(reminders.timeLocal, '19:00');
  if (targetMinutes === null) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return currentMinutes >= targetMinutes && !wasNotifiedToday(reminders, 'daily', now);
}

export function isStreakRiskDueNow(
  reminders: ReminderSettings,
  currentStreak: number,
  isActiveToday: boolean,
  now: Date = new Date()
): boolean {
  if (!reminders.streakRiskEnabled) return false;
  if (currentStreak <= 0 || isActiveToday) return false;
  const targetMinutes = parseTimeMinutes(reminders.streakRiskTimeLocal, '21:00');
  if (targetMinutes === null) return false;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return currentMinutes >= targetMinutes && !wasNotifiedToday(reminders, 'streakRisk', now);
}

export function shouldNotifyGoalCompleted(
  reminders: ReminderSettings,
  isGoalMet: boolean,
  now: Date = new Date()
): boolean {
  if (reminders.goalCompletedEnabled === false) return false;
  if (!isGoalMet) return false;
  return !wasNotifiedToday(reminders, 'goalCompleted', now);
}

export function shouldNotifyNewStreakRecord(
  reminders: ReminderSettings,
  currentStreak: number,
  previousLongestStreak: number,
  now: Date = new Date()
): boolean {
  if (reminders.streakRecordEnabled === false) return false;
  if (currentStreak < 2 || currentStreak <= previousLongestStreak) return false;
  return !wasNotifiedToday(reminders, 'streakRecord', now);
}

export function showBrowserNotificationIfPermitted(
  title: string,
  body: string,
  tag: string
): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      tag,
      icon: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}

const ICS_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function buildReminderIcsContent(
  reminders: ReminderSettings,
  summary: string,
  description: string
): string {
  const [hhStr, mmStr] = reminders.timeLocal.split(':');
  const hh = Number(hhStr) || 19;
  const mm = Number(mmStr) || 0;

  const now = new Date();
  const y = now.getFullYear();
  const m = pad2(now.getMonth() + 1);
  const d = pad2(now.getDate());
  const dtStart = `${y}${m}${d}T${pad2(hh)}${pad2(mm)}00`;

  const endTotalMin = hh * 60 + mm + 15;
  const endHh = pad2(Math.floor(endTotalMin / 60) % 24);
  const endMm = pad2(endTotalMin % 60);
  const dtEnd = `${y}${m}${d}T${endHh}${endMm}00`;

  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const byDay =
    reminders.daysOfWeek.length > 0
      ? reminders.daysOfWeek.map((day) => ICS_DAYS[day]).filter(Boolean).join(',')
      : 'MO,TU,WE,TH,FR,SA,SU';

  const escapeIcs = (val: string) =>
    val.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vocabulary OS//Study Reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:vocabulary-os-daily-reminder@local`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${byDay}`,
    `SUMMARY:${escapeIcs(summary)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(summary)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadReminderIcs(
  reminders: ReminderSettings,
  summary: string,
  description: string
): void {
  const content = buildReminderIcsContent(reminders, summary, description);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'vocabulary-os-reminder.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
