/** iCalendar (RFC 5545) export for Google, Apple and Outlook calendars. */
import type { CalendarEvent } from './calendar';
import { addDays } from './time';

const escape = (text: string): string => text.replace(/([\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** Fold a content line at 75 octets without splitting a character. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let out = '';
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) { out += '\r\n '; size = 1; }
    out += char;
    size += bytes;
  }
  return out;
}

/**
 * Build a calendar of all-day events. UIDs are stable, so importing again
 * updates events instead of duplicating them.
 */
export function toIcs(events: CalendarEvent[], calendarName: string, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const compact = (date: string): string => date.replace(/-/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ClarityPath//SURYA VADYAAR//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escape(calendarName)}`];
  for (const event of events) {
    const id = `${event.date}-${event.kind}-${event.name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    lines.push('BEGIN:VEVENT', `UID:${id}@surya-vadyaar`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(event.date)}`, `DTEND;VALUE=DATE:${compact(addDays(event.date, 1))}`, `SUMMARY:${escape(event.name)}`, `DESCRIPTION:${escape(event.detail)}`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
