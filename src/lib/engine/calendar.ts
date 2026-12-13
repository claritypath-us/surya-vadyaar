/** Yearly observances: festivals, monthly days, janma nakshatra and annual thithi. */
import { load } from 'js-yaml';
import { lunarMonth, nakshatraAt, phaseAfter, tithiAt, type Place } from './astro';
import { NAKSHATRAS, TAMIL_MONTHS, tithiName } from './names';
import { dayPeriods, sunTimes, tamilDate } from './panchang';
import { addDays, localDate, toInstant } from './time';
import rulesText from './rules.yml?raw';

/** Instant of a day used to decide which tithi the day carries. */
export type Reference = 'sunrise' | 'madhyahna' | 'aparahna' | 'sunset' | 'midnight';
export type EventKind = 'festival' | 'amavasya' | 'purnima' | 'ekadasi' | 'pradosham' | 'janma' | 'shraddha';

/** One all-day calendar entry. */
export interface CalendarEvent { date: string; name: string; kind: EventKind; detail: string }

interface FestivalRule { name: string; lunarMonth?: string; tamilMonth?: string; tithi: number; at: Reference }
interface Rules {
  festivals: FestivalRule[];
  solar: { name: string; tamilMonth: string }[];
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

/** Festivals and monthly observances of a year. */
export function yearEvents(year: number, place: Place): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  const cache = new Map<string, Occurrence[]>();
  const occurrences = (tithi: number, at: Reference): Occurrence[] => {
    const key = `${tithi}|${at}`;
    let found = cache.get(key);
    if (!found) cache.set(key, (found = tithiOccurrences(tithi, at, year, place)));
    return found;
  };
  for (const rule of RULES.festivals) {
    for (const o of occurrences(rule.tithi, rule.at)) {
      // Lunar festivals skip the intercalary month.
      const month = lunarMonth(new Date((o.start.getTime() + o.end.getTime()) / 2));
      const matches = rule.tamilMonth ? monthName(o.date, place) === rule.tamilMonth : month.name === rule.lunarMonth && !month.adhika;
      if (matches) events.push({ date: o.date, name: rule.name, kind: 'festival', detail: `${tithiName(rule.tithi)} at ${rule.at}, ${rule.tamilMonth ?? rule.lunarMonth} month` });
    }
  }
  for (let date = `${year}-01-01`; date.startsWith(`${year}-`); date = addDays(date, 1)) {
    const today = tamilDate(date, place);
    if (today.day !== 1) continue;
    for (const rule of RULES.solar) {
      if (TAMIL_MONTHS[today.month] === rule.tamilMonth) events.push({ date, name: rule.name, kind: 'festival', detail: `First day of ${rule.tamilMonth}` });
    }
  }
  for (const rule of RULES.monthly) {
    for (const tithi of rule.tithis) {
      for (const o of occurrences(tithi, rule.at)) events.push({ date: o.date, name: rule.name, kind: rule.kind, detail: `${tithiName(tithi)}, ${monthName(o.date, place)} month` });
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/**
 * The yearly janma nakshatra day: the birth star in the birth's Tamil month.
 * When the star falls twice in that month, the later day is used.
 */
export function janmaNakshatraDay(name: string, birth: { date: string; time: string }, birthPlace: Place, year: number, place: Place): CalendarEvent | null {
  const instant = toInstant(birth.date, birth.time, birthPlace.timeZone);
  const star = nakshatraAt(instant);
  const month = tamilDate(birth.date, birthPlace).month;
  let chosen: string | null = null;
  let during: string | null = null;
  for (let date = `${year}-01-01`; date.startsWith(`${year}-`); date = addDays(date, 1)) {
    if (tamilDate(date, place).month !== month) continue;
    const { sunrise, nextSunrise } = sunTimes(date, place);
    const atSunrise = nakshatraAt(sunrise);
    if (atSunrise === star) chosen = date;
    else if (atSunrise === ((star + 25) % 27) + 1 && nakshatraAt(nextSunrise) !== atSunrise) during = date;
  }
  const date = chosen ?? during;
  return date ? { date, name: `${name}: janma nakshatra`, kind: 'janma', detail: `${NAKSHATRAS[star - 1]} in ${TAMIL_MONTHS[month]}` } : null;
}

/**
 * The annual thithi (shraddha) of a departed person: the death tithi in the
 * death's Tamil month, decided at aparahna.
 */
export function shraddhaDay(name: string, death: { date: string; time?: string }, deathPlace: Place, year: number, place: Place): CalendarEvent | null {
  const instant = death.time ? toInstant(death.date, death.time, deathPlace.timeZone) : referenceInstant(death.date, deathPlace, 'aparahna');
  const tithi = tithiAt(instant);
  const month = tamilDate(death.date, deathPlace).month;
  const lunar = lunarMonth(instant).index;
  const all = tithiOccurrences(tithi, 'aparahna', year, place);
  let matches = all.filter((o) => tamilDate(o.date, place).month === month);
  if (matches.length === 0) matches = all.filter((o) => lunarMonth(o.start).index === lunar);
  // Two in one solar month: prefer the same lunar month, else the later one.
  const chosen = matches.find((o) => lunarMonth(o.start).index === lunar) ?? matches.at(-1);
  return chosen ? { date: chosen.date, name: `${name}: annual thithi`, kind: 'shraddha', detail: `${tithiName(tithi)} in ${TAMIL_MONTHS[month]}` } : null;
}
