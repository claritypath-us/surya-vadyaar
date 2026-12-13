/** Yuga and year reckoning of the traditional (Surya Siddhanta) calendar. */
import type { Place } from './astro';
import { SAMVATSARAS } from './names';
import { tamilDate } from './panchang';

export const KALI_YUGA_YEARS = 432_000;

/** Kali, Saka and samvatsara years of a date; the year turns at Puthandu. */
export function yugaFor(date: string, place: Place): { yuga: string; kaliYear: number; sakaYear: number; samvatsara: string; remaining: number } {
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(5, 7));
  // Before Puthandu (mid April) the previous year still runs.
  const before = month < 4 || (month === 4 && tamilDate(date, place).month === 11);
  const start = before ? year - 1 : year;
  const kaliYear = start + 3101;
  return { yuga: 'Kali Yuga', kaliYear, sakaYear: start - 78, samvatsara: SAMVATSARAS[(((start - 1987) % 60) + 60) % 60] as string, remaining: KALI_YUGA_YEARS - kaliYear };
}
