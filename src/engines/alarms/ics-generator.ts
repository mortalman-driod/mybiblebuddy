import type { ReadingAlarm } from '@/db/schema';

const ICS_DAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Generates an RFC 5545 iCalendar (.ics) file containing recurring VEVENTs + VALARMs
 * so the user's iPhone or Android native Calendar / Reminders / Alarm system rings
 * reliably even when the phone is locked or in battery-saver mode, with a 1-tap deep link
 * straight into Selah's Bible Reader or Audiobook Player.
 */
export function generateAlarmIcsContent(
  alarms: ReadingAlarm[],
  appOrigin = 'https://selah-pwa.vercel.app'
): string {
  const now = new Date();
  const dtStamp =
    `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}T` +
    `${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Selah Spiritual Study & Audiobook PWA//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Selah Bible & Book Study Alarms',
  ];

  for (const alarm of alarms) {
    if (!alarm.enabled) continue;

    const [hourStr, minStr] = alarm.timeOfDay.split(':');
    const hour = parseInt(hourStr || '6', 10);
    const minute = parseInt(minStr || '0', 10);

    const startLocal =
      `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}T` +
      `${pad2(hour)}${pad2(minute)}00`;

    const endHour = minute + 20 >= 60 ? (hour + 1) % 24 : hour;
    const endMinute = (minute + 20) % 60;
    const endLocal =
      `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}T` +
      `${pad2(endHour)}${pad2(endMinute)}00`;

    const byDay =
      alarm.daysOfWeek.length > 0 && alarm.daysOfWeek.length < 7
        ? `;BYDAY=${alarm.daysOfWeek.map((d) => ICS_DAY_CODES[d] ?? 'MO').join(',')}`
        : '';

    const targetPath =
      alarm.actionType === 'read-bible'
        ? '/bible?autoplay=true'
        : alarm.actionType === 'listen-book'
          ? '/library?resume=true'
          : alarm.actionType === 'growth-track'
            ? '/tracks'
            : '/meditate';

    const deepLink = `${appOrigin}${targetPath}`;
    const actionDescription =
      alarm.actionType === 'read-bible'
        ? 'Time to read & listen to your daily Bible chapter in Selah.'
        : alarm.actionType === 'listen-book'
          ? 'Time to continue listening to your spiritual book in Selah.'
          : alarm.actionType === 'growth-track'
            ? 'Time for today’s Spiritual Growth Track & Faith Confession.'
            : 'Time for quiet meditation and Scripture reflection.';

    lines.push(
      'BEGIN:VEVENT',
      `UID:selah-alarm-${alarm.id}@selah.app`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${startLocal}`,
      `DTEND:${endLocal}`,
      `RRULE:FREQ=DAILY${byDay}`,
      `SUMMARY:Selah: ${alarm.label.replace(/[,;]/g, ' ')}`,
      `DESCRIPTION:${actionDescription}\\nOpen directly: ${deepLink}`,
      `URL:${deepLink}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:DISPLAY',
      `DESCRIPTION:${alarm.label} — Tap to open Selah`,
      'END:VALARM',
      'BEGIN:VALARM',
      'TRIGGER:-PT0M',
      'ACTION:AUDIO',
      'END:VALARM',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
