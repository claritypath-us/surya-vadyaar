/** Yearly observances: festivals, monthly days, janma nakshatra and annual thithi. */
import { load } from 'js-yaml';
import { lunarMonth, nakshatraAt, phaseAfter, sunSignAt, tithiAt, type Place } from './astro';
import { LUNAR_MONTHS, NAKSHATRAS, TAMIL_MONTHS, tithiName } from './names';
import { dayPeriods, sunTimes, tamilDate } from './panchang';
import { addDays, localDate, toInstant, weekdayOf } from './time';
import { placeKey, yearDays, type YearDay } from './year';
import rulesText from './rules.yml?raw';

/** Instant of a day used to decide which tithi the day carries. */
export type Reference = 'sunrise' | 'madhyahna' | 'aparahna' | 'sunset' | 'midnight';
export type EventKind = 'festival' | 'holiday' | 'amavasya' | 'purnima' | 'ekadasi' | 'pradosham' | 'janma' | 'shraddha' | 'birthday' | 'anniversary';

/** One all-day calendar entry. `personId` marks a family day. */
export interface CalendarEvent { date: string; name: string; kind: EventKind; detail: string; personId?: string }

interface FestivalRule { name: string; lunarMonth?: string; tamilMonth?: string; tithi: number; at: Reference }
interface Rules {
  festivals: FestivalRule[];
  stars: { name: string; tamilMonth: string; nakshatra: string; at: Reference }[];
  days: { name: string; tamilMonth: string; day: number }[];
  relative: { name: string; of: string; days?: number; weekdayBefore?: number }[];
  civil: { name: string; on: string }[];
  exceptions: { name: string; date: string }[];
  monthly: { name: string; kind: EventKind; tithis: number[]; at: Reference }[];
}
export const RULES = load(rulesText) as Rules;

/** The deciding instant of a civil date. */
export function referenceInstant(date: string, place: Place, at: Reference): Date {
  const { sunrise, sunset, nextSunrise } = sunTimes(date, place);
  const middle = (a: Date, b: Date): Date => new Date((a.getTime() + b.getTime()) / 2);
  if (at === 'sunrise') return sunrise;
  if (at === 'sunset') return sunset;
  if (at === 'madhyahna') return middle(sunrise, sunset);
  if (at === 'midnight') return middle(sunset, nextSunrise);
  const { start, end } = dayPeriods(date, place).aparahna;
  return middle(start, end);
}

/** One occurrence of a tithi and the civil date that observes it. */
export interface Occurrence { date: string; start: Date; end: Date }

/**
 * Every occurrence of a tithi whose observing date falls in a year. The first
 * day whose reference instant lies inside the tithi observes it; a tithi that
 * misses every reference instant is observed the day it begins.
 */
export function tithiOccurrences(tithi: number, at: Reference, year: number, place: Place): Occurrence[] {
  const key = `${tithi}|${at}|${year}|${placeKey(place)}`;
  let found = occurrenceCache.get(key);
  if (!found) occurrenceCache.set(key, (found = findOccurrences(tithi, at, year, place)));
  return found;
}

const occurrenceCache = new Map<string, Occurrence[]>();

function findOccurrences(tithi: number, at: Reference, year: number, place: Place): Occurrence[] {
  const result: Occurrence[] = [];
  let cursor = new Date(Date.UTC(year - 1, 11, 1));
  const stop = new Date(Date.UTC(year + 1, 0, 3));
  while (cursor < stop) {
    const start = phaseAfter((tithi - 1) * 12, cursor);
    const end = phaseAfter(tithi * 12, start, 3);
    const first = localDate(start, place.timeZone);
    let chosen: string | undefined;
    for (let offset = -1; offset <= 2 && !chosen; offset++) {
      const date = addDays(first, offset);
      const instant = referenceInstant(date, place, at);
      if (instant >= start && instant < end) chosen = date;
    }
    if (!chosen) chosen = start < sunTimes(first, place).sunrise ? addDays(first, -1) : first;
    if (chosen.startsWith(`${year}-`)) result.push({ date: chosen, start, end });
    cursor = new Date(end.getTime() + 20 * 86_400_000);
  }
  return result;
}

const monthName = (date: string, place: Place): string => TAMIL_MONTHS[tamilDate(date, place).month] as string;

/**
 * The day a nakshatra is observed within one Tamil month: the days whose
 * reference instant carries it, else the day on which it falls between two
 * sunrises.
 */
function starDays(days: YearDay[], month: number, star: number, at: Reference, place: Place): string[] {
  const inMonth = days.filter((d) => d.tamilMonth === month);
  const found = inMonth.filter((d) => (at === 'sunrise' ? d.nakshatra : nakshatraAt(referenceInstant(d.date, place, at))) === star);
  if (found.length) return found.map((d) => d.date);
  const before = ((star + 25) % 27) + 1;
  return inMonth.filter((d) => d.nakshatra === before && d.nextNakshatra !== before).map((d) => d.date);
}

/** Festivals, civil holidays and monthly observances of a year. */
export function yearEvents(year: number, place: Place): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const add = (date: string, name: string, kind: EventKind, detail: string): number => events.push({ date, name, kind, detail });
  for (const rule of RULES.festivals) {
    for (const o of tithiOccurrences(rule.tithi, rule.at, year, place)) {
      // Lunar festivals skip the intercalary month.
      const month = lunarMonth(new Date((o.start.getTime() + o.end.getTime()) / 2));
      const matches = rule.tamilMonth ? monthName(o.date, place) === rule.tamilMonth : month.name === rule.lunarMonth && !month.adhika;
      if (matches) add(o.date, rule.name, 'festival', `${tithiName(rule.tithi)} at ${rule.at}, ${rule.tamilMonth ?? rule.lunarMonth} month`);
    }
  }
  const days = yearDays(year, place);
  for (const rule of RULES.stars) {
    const month = TAMIL_MONTHS.indexOf(rule.tamilMonth);
    const found = starDays(days, month, NAKSHATRAS.indexOf(rule.nakshatra) + 1, rule.at, place);
    // A star that returns within the month is observed the later time.
    const date = found.at(-1);
    if (date) add(date, rule.name, 'festival', `${rule.nakshatra} in ${rule.tamilMonth}`);
  }
  for (const day of days) {
    for (const rule of RULES.days) {
      if (TAMIL_MONTHS[day.tamilMonth] === rule.tamilMonth && day.tamilDay === rule.day) add(day.date, rule.name, 'festival', `${rule.tamilMonth} ${rule.day}`);
    }
  }
  for (const exception of RULES.exceptions) {
    if (!exception.date.startsWith(`${year}-`)) continue;
    for (const event of events.filter((e) => e.name === exception.name)) event.date = exception.date;
  }
  for (const rule of RULES.relative) {
    for (const base of events.filter((e) => e.name === rule.of)) {
      const offset = rule.weekdayBefore === undefined ? (rule.days as number) : -(((weekdayOf(base.date) - rule.weekdayBefore + 6) % 7) + 1);
      const date = addDays(base.date, offset);
      if (date.startsWith(`${year}-`)) add(date, rule.name, 'festival', rule.weekdayBefore === undefined ? `${Math.abs(offset)} day${Math.abs(offset) > 1 ? 's' : ''} ${offset < 0 ? 'before' : 'after'} ${rule.of}` : `Before ${rule.of}`);
    }
  }
  for (const rule of RULES.civil) add(`${year}-${rule.on}`, rule.name, 'holiday', 'Fixed date');
  for (const rule of RULES.monthly) {
    for (const tithi of rule.tithis) {
      for (const o of tithiOccurrences(tithi, rule.at, year, place)) add(o.date, rule.name, rule.kind, `${tithiName(tithi)}, ${monthName(o.date, place)} month`);
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/**
 * Which of two candidate days a family keeps: the one in the original lunar
 * month, else the one closest to the Gregorian anniversary (KULA's rule).
 */
function pickDay(candidates: { date: string; lunar: () => number }[], lunar: number, original: string, year: number): string | undefined {
  if (candidates.length < 2) return candidates[0]?.date;
  const [, month, day] = original.split('-').map(Number) as [number, number, number];
  const anniversary = Date.UTC(year, month - 1, day);
  const rank = (c: { date: string; lunar: () => number }): [number, number] => [c.lunar() === lunar ? 0 : 1, Math.abs(Date.parse(c.date) - anniversary)];
  return candidates.map((c) => ({ date: c.date, rank: rank(c) })).sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1] || a.date.localeCompare(b.date))[0]?.date;
}

/** A birth star or Tamil month the family has recorded, used instead of the computed one. */
export interface BirthRecord { nakshatra?: number; tamilMonth?: number }

/**
 * The yearly janma nakshatra day: the birth star in the birth month. That month
 * is the sun's rashi at birth, which near a sankranti can differ from the civil
 * Tamil date.
 */
export function janmaNakshatraDay(name: string, birth: { date: string; time: string }, birthPlace: Place, year: number, place: Place, record: BirthRecord = {}): CalendarEvent | null {
  const instant = toInstant(birth.date, birth.time, birthPlace.timeZone);
  const star = record.nakshatra ?? nakshatraAt(instant);
  const month = record.tamilMonth ?? sunSignAt(instant);
  const found = starDays(yearDays(year, place), month, star, 'sunrise', place)
    .map((date) => ({ date, lunar: () => lunarMonth(sunTimes(date, place).sunrise).index }));
  const date = pickDay(found, lunarMonth(instant).index, birth.date, year);
  return date ? { date, name: `${name}: janma nakshatra`, kind: 'janma', detail: `${NAKSHATRAS[star - 1]} in ${TAMIL_MONTHS[month]}` } : null;
}

/** A tithi or month the family has recorded, used instead of the computed one. */
export interface DeathRecord { tithi?: number; tamilMonth?: number; lunarMonth?: number }

/**
 * The annual thithi (shraddha) of a departed person: the death tithi in the
 * death month (the sun's rashi then), decided at aparahna.
 */
export function shraddhaDay(name: string, death: { date: string; time?: string }, deathPlace: Place, year: number, place: Place, record: DeathRecord = {}): CalendarEvent | null {
  const instant = death.time ? toInstant(death.date, death.time, deathPlace.timeZone) : referenceInstant(death.date, deathPlace, 'aparahna');
  const tithi = record.tithi ?? tithiAt(instant);
  const month = record.tamilMonth ?? sunSignAt(instant);
  const lunar = record.lunarMonth ?? lunarMonth(instant).index;
  const all = tithiOccurrences(tithi, 'aparahna', year, place);
  // A recorded lunar month outranks the solar month computed from the date.
  let matches = record.lunarMonth !== undefined && record.tamilMonth === undefined
    ? all.filter((o) => lunarMonth(o.start).index === lunar && !lunarMonth(o.start).adhika)
    : all.filter((o) => tamilDate(o.date, place).month === month);
  if (matches.length === 0) matches = all.filter((o) => lunarMonth(o.start).index === lunar);
  const date = pickDay(matches.map((o) => ({ date: o.date, lunar: () => lunarMonth(o.start).index })), lunar, death.date, year);
  const when = record.lunarMonth !== undefined && record.tamilMonth === undefined ? `${LUNAR_MONTHS[lunar]} month` : TAMIL_MONTHS[month];
  return date ? { date, name: `${name}: annual thithi`, kind: 'shraddha', detail: `${tithiName(tithi)} in ${when}` } : null;
}
