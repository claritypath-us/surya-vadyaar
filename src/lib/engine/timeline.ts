/**
 * Deep time: events from YAML and the traditional (Surya Siddhanta and Puranic)
 * position of any year. A year here is an astronomical year with a fraction:
 * 1 BCE is 0, 3102 BCE is -3101.
 */
import { load } from 'js-yaml';
import { COSMOS } from './cosmos';
import { SAMVATSARAS } from './names';
import timelineText from './timeline.yml?raw';

export const EVENT_KINDS = ['earth', 'life', 'people', 'history', 'tradition', 'future', 'family'] as const;
export type TimelineKind = (typeof EVENT_KINDS)[number];
export interface TimelineEvent { name: string; kind: TimelineKind; year: number; date?: string; text?: string }
/** A geological stage, in years before the present. */
export interface Stage { name: string; fromAgo: number; toAgo: number; text: string }

const [KRITA, TRETA, DVAPARA, KALI] = COSMOS.yugas.map((y) => y.years) as [number, number, number, number];
const MAHAYUGA = KRITA + TRETA + DVAPARA + KALI;
const MANVANTARA = 71 * MAHAYUGA;
const KALPA = 1000 * MAHAYUGA;
const KALI_OFFSET = 3101;
/** Years from the start of the present kalpa to astronomical year 0. */
const KALPA_AT_ZERO = (COSMOS.current.manvantara - 1) * MANVANTARA + COSMOS.current.manvantara * KRITA + (COSMOS.current.mahayuga - 1) * MAHAYUGA + KRITA + TRETA + DVAPARA + KALI_OFFSET;
/** Day of the year, as a fraction, on which the Tamil new year falls. */
const PUTHANDU = 0.283;

/** Astronomical year (with fraction) of an ISO date. */
export function yearOfDate(date: string): number {
  const year = Number(date.slice(0, 4));
  const at = Date.parse(`${date}T12:00:00Z`);
  const start = new Date(0).setUTCFullYear(year, 0, 1);
  const end = new Date(0).setUTCFullYear(year + 1, 0, 1);
  return year + (at - start) / (end - start);
}

/** ISO date of a fractional year, for the span in which day-level panchangam is offered (1000–2999 CE). */
export function dateOfYear(year: number): string | null {
  if (year < 1000 || year >= 3000) return null;
  const whole = Math.floor(year);
  const start = new Date(0).setUTCFullYear(whole, 0, 1);
  const end = new Date(0).setUTCFullYear(whole + 1, 0, 1);
  return new Date(start + (year - whole) * (end - start)).toISOString().slice(0, 10);
}

/** Turn one YAML entry into an event, rejecting entries without a single clear time. */
function toEvent(entry: unknown, index: number, present: number): TimelineEvent {
  const raw = (entry ?? {}) as Record<string, unknown>;
  const label = typeof raw.name === 'string' ? raw.name : `Event ${index + 1}`;
  const given = ['ago', 'ahead', 'bce', 'ce', 'date', 'kalpaYear'].filter((key) => raw[key] !== undefined);
  if (typeof raw.name !== 'string' || given.length !== 1) throw new Error(`${label}: give a name and exactly one of ago, ahead, bce, ce, date or kalpaYear.`);
  const kind = (raw.kind ?? 'history') as TimelineKind;
  if (!EVENT_KINDS.includes(kind)) throw new Error(`${label}: kind must be one of ${EVENT_KINDS.join(', ')}.`);
  const key = given[0]!;
  const extra = typeof raw.text === 'string' ? { text: raw.text } : {};
  if (key === 'date') {
    const date = raw.date instanceof Date ? raw.date.toISOString().slice(0, 10) : String(raw.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new Error(`${label}: write the date as 'YYYY-MM-DD'.`);
    return { name: raw.name, kind, year: yearOfDate(date), date, ...extra };
  }
  const value = Number(raw[key]);
  if (!Number.isFinite(value) || value < 0) throw new Error(`${label}: ${key} must be a positive number.`);
  const years: Record<string, number> = { ago: present - value, ahead: present + value, bce: 1 - value + 0.5, ce: value + 0.5, kalpaYear: value - KALPA_AT_ZERO + 0.5 };
  return { name: raw.name, kind, year: years[key]!, ...extra };
}

/**
 * Read a timeline document (the built-in one, or a user's own).
 * @param text YAML with optional `stages` and `events` lists.
 * @param present The current year, against which `ago` is measured.
 */
export function parseTimeline(text: string, present: number): { stages: Stage[]; events: TimelineEvent[] } {
  const data = (text.trim() ? load(text) : {}) as { stages?: Stage[]; events?: unknown } | unknown[] | null;
  const events = Array.isArray(data) ? data : data?.events ?? [];
  if (!Array.isArray(events)) throw new Error('`events` must be a list.');
  return { stages: Array.isArray(data) ? [] : data?.stages ?? [], events: events.map((e, i) => toEvent(e, i, present)).sort((a, b) => a.year - b.year) };
}

/** The built-in timeline. */
export const builtInTimeline = (present: number): { stages: Stage[]; events: TimelineEvent[] } => parseTimeline(timelineText, present);

/** Where a year falls in the traditional reckoning. */
export interface VedicMoment {
  inNight: boolean;
  /** Years since the start of this day or night of Brahma, and its length. */
  kalpaElapsed: number;
  /** 0 is the present kalpa, -1 the one before. */
  kalpa: number;
  /** Null during a night of Brahma or a twilight between manvantaras. */
  manvantara: { number: number; manu: string; mahayuga: number; yuga: string; yearInYuga: number; yugaYears: number } | null;
  summary: string;
  /** Year counts of the Kali era; null before it begins or after it ends. */
  era: { kali: number; saka: number | null; samvatsara: string } | null;
}

/** Locate a fractional astronomical year in kalpa, manvantara and yuga. */
export function vedicMoment(year: number): VedicMoment {
  // The traditional year turns at Puthandu, in mid April.
  const vedicYear = Math.floor(year - PUTHANDU);
  const elapsed = KALPA_AT_ZERO + vedicYear;
  const cycle = 2 * KALPA;
  const kalpa = Math.floor(elapsed / cycle);
  const inCycle = elapsed - kalpa * cycle;
  const inNight = inCycle >= KALPA;
  const kalpaElapsed = inNight ? inCycle - KALPA : inCycle;
  const which = kalpa === 0 ? 'the present kalpa' : kalpa < 0 ? 'the kalpa before this one' : 'a later kalpa';
  const base = { inNight, kalpaElapsed, kalpa, manvantara: null, era: null };
  if (inNight) return { ...base, summary: `The night of Brahma following ${which}: creation is withdrawn.` };
  // A day of Brahma: a twilight, then fourteen manvantaras each followed by a twilight.
  const afterFirst = kalpaElapsed - KRITA;
  if (afterFirst < 0) return { ...base, summary: `The opening twilight of ${which}.` };
  const index = Math.floor(afterFirst / (MANVANTARA + KRITA));
  const inPeriod = afterFirst - index * (MANVANTARA + KRITA);
  const manu = COSMOS.manus[index]!;
  if (inPeriod >= MANVANTARA) return { ...base, summary: `The twilight after the Manvantara of ${manu} in ${which}.` };
  const mahayuga = Math.floor(inPeriod / MAHAYUGA) + 1;
  let inYuga = inPeriod % MAHAYUGA;
  let age = 0;
  const lengths = [KRITA, TRETA, DVAPARA, KALI];
  while (inYuga >= lengths[age]!) inYuga -= lengths[age++]!;
  const yuga = COSMOS.yugas[age]!.name;
  const kali = vedicYear + KALI_OFFSET;
  const era = kalpa === 0 && kali >= 0 && kali < KALI
    ? { kali, saka: vedicYear >= 78 ? vedicYear - 78 : null, samvatsara: SAMVATSARAS[(((vedicYear - 1987) % 60) + 60) % 60]! }
    : null;
  return {
    ...base,
    manvantara: { number: index + 1, manu, mahayuga, yuga, yearInYuga: inYuga, yugaYears: lengths[age]! },
    summary: `${yuga} of Mahayuga ${mahayuga}, Manvantara of ${manu} (${index + 1} of 14), in ${which}.`,
    era,
  };
}

/** How the common calendar names a year: a BCE/CE year nearby, or a distance in deep time. */
export function calendarLabel(year: number, present: number): string {
  const distance = present - year;
  const size = Math.abs(distance);
  if (size < 20_000) return year >= 1 ? `${Math.floor(year)} CE` : `${1 - Math.floor(year)} BCE`;
  const number = size >= 1e9 ? `${+(size / 1e9).toFixed(2)} billion` : size >= 1e6 ? `${+(size / 1e6).toFixed(1)} million` : Math.round(size).toLocaleString('en-US');
  return distance > 0 ? `${number} years ago` : `${number} years from now`;
}
