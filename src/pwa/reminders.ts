import type { ReminderSettings } from '@contracts/models';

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

export function isReminderDueNow(
  reminders: ReminderSettings,
  now: Date = new Date()
): boolean {
  if (!reminders.enabled) return false;
  const day = now.getDay(); // 0 = Sun .. 6 = Sat
  if (!reminders.daysOfWeek.includes(day)) return false;

  const [hhStr, mmStr] = reminders.timeLocal.split(':');
  const hh = Number(hhStr);
  const mm = Number(mmStr);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hh * 60 + mm;
  const todayIsoDate = getLocalDateKey(now);

  return currentMinutes >= targetMinutes && reminders.lastNotifiedDate !== todayIsoDate;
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
