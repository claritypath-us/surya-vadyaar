/** A family's own days: birthdays, birth stars, annual thithis and anniversaries. */
import type { Place } from './astro';
import { janmaNakshatraDay, shraddhaDay, type CalendarEvent } from './calendar';
import { LUNAR_MONTHS, NAKSHATRAS, NAKSHATRAS_TAMIL, TAMIL_MONTHS, TITHIS } from './names';
import { addDays } from './time';

/** What a family has recorded for rituals, where it differs from the computed value. */
export interface Ritual {
  birthTime?: string; deathTime?: string;
  birthNakshatra?: string; birthMasa?: string;
  deathTithi?: string; deathPaksha?: string; deathMasa?: string;
  include?: boolean;
  /** Where this person's days are observed. */
  place?: Place;
}

/** One person as far as the calendar is concerned. Dates are YYYY-MM-DD, times HH:MM. */
export interface FamilyMember {
  id: string; name: string;
  birthDate?: string; birthTime?: string; place?: Place | null;
  deathDate?: string; deathTime?: string;
  /** True for someone who has passed away even when the date is not known. */
  deceased?: boolean;
  ritual?: Ritual | null;
}

/** A yearly family day such as a wedding anniversary. */
export interface Anniversary { id: string; name: string; date: string }

const plain = (text: string): string => text.toLowerCase().replace(/[^a-z]/g, '');

function indexIn(value: string | undefined, ...lists: (readonly string[])[]): number | undefined {
  if (!value) return undefined;
  for (const list of lists) {
    const found = list.findIndex((name) => plain(name) === plain(value));
    if (found >= 0) return found;
  }
  return undefined;
}

/** Tithi number 1-30 from a name and fortnight, or undefined when unreadable. */
export function parseTithi(value: string | undefined, paksha?: string): number | undefined {
  if (!value) return undefined;
  // Spellings vary: Dvitiya/Dwitiya, Shashti/Shashthi, Chaturdashi/Chaturdasi.
  const spelled = (name: string): string => plain(name).replace(/v/g, 'w').replace(/h/g, '');
  const text = spelled(value).replace(/pratama$/, 'pratipada');
  if (/^(amawasya|amawasai)$/.test(text)) return 30;
  if (/^(purnima|pournami|poornima)$/.test(text)) return 15;
  const day = TITHIS.findIndex((name) => text.endsWith(spelled(name)));
  if (day < 0) return undefined;
  return /krishna|theipirai|waning/.test(plain(`${paksha ?? ''}${value}`)) ? day + 16 : day + 1;
}

const nakshatraNumber = (value: string | undefined): number | undefined => {
  const found = indexIn(value, NAKSHATRAS, NAKSHATRAS_TAMIL);
  return found === undefined ? undefined : found + 1;
};

/** The same month and day in another year; 29 February is kept on 28 February in common years. */
function sameDay(date: string, year: number): string {
  const [, month, day] = date.split('-');
  const next = `${year}-${month}-${day}`;
  return addDays(next, 0) === next ? next : `${year}-02-28`;
}

/** The days of one person in a year. */
export function memberEvents(member: FamilyMember, year: number, place: Place): CalendarEvent[] {
  const ritual = member.ritual ?? {};
  if (ritual.include === false) return [];
  const observed = ritual.place ?? place;
  const born = member.place ?? place;
  const events: (CalendarEvent | null)[] = [];
  if (member.deathDate || member.deceased) {
    if (member.deathDate) {
      const lunar = indexIn(ritual.deathMasa, LUNAR_MONTHS);
      const tamil = indexIn(ritual.deathMasa, TAMIL_MONTHS);
      events.push(shraddhaDay(member.name, { date: member.deathDate, time: ritual.deathTime || member.deathTime }, born, year, observed,
        { tithi: parseTithi(ritual.deathTithi, ritual.deathPaksha), tamilMonth: tamil, lunarMonth: tamil === undefined ? lunar : undefined }));
    }
  } else if (member.birthDate && Number(member.birthDate.slice(0, 4)) <= year) {
    events.push({ date: sameDay(member.birthDate, year), name: `${member.name}: birthday`, kind: 'birthday', detail: `Born ${member.birthDate.slice(0, 4)}` });
    events.push(janmaNakshatraDay(member.name, { date: member.birthDate, time: ritual.birthTime || member.birthTime || '12:00' }, born, year, observed,
      { nakshatra: nakshatraNumber(ritual.birthNakshatra), tamilMonth: indexIn(ritual.birthMasa, TAMIL_MONTHS) }));
  }
  return events.filter((e): e is CalendarEvent => e !== null).map((e) => ({ ...e, personId: member.id }));
}

/** Every family day of a year, in date order. */
export function familyEvents(year: number, members: FamilyMember[], place: Place, anniversaries: Anniversary[] = []): CalendarEvent[] {
  const events = members.flatMap((m) => memberEvents(m, year, place));
  for (const a of anniversaries) {
    const since = year - Number(a.date.slice(0, 4));
    if (since > 0) events.push({ date: sameDay(a.date, year), name: a.name, kind: 'anniversary', detail: `${since} year${since > 1 ? 's' : ''}` });
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}
