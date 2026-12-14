/** A year laid out day by day: the base of the printed calendar and the birth-star search. */
import { nakshatraAt, sunSignAt, tithiAt, type Place } from './astro';
import { sunTimes, tamilDate } from './panchang';
import { addDays, weekdayOf } from './time';

/** What a civil day carries, reckoned at sunrise. */
export interface YearDay {
  date: string; weekday: number;
  tamilMonth: number; tamilDay: number;
  tithi: number; nakshatra: number; nextNakshatra: number;
}

const cache = new Map<string, YearDay[]>();

/** Cache key of a place; the name does not change the computation. */
export const placeKey = (place: Place): string => `${place.lat}|${place.lon}|${place.elevation}|${place.timeZone}`;

/** Every day of a year at a place. Computed once, then remembered. */
export function yearDays(year: number, place: Place): YearDay[] {
  const key = `${year}|${placeKey(place)}`;
  let days = cache.get(key);
  if (days) return days;
  days = [];
  let { month, day } = tamilDate(`${year}-01-01`, place);
  for (let date = `${year}-01-01`; date.startsWith(`${year}-`); date = addDays(date, 1)) {
    const { sunrise, sunset, nextSunrise } = sunTimes(date, place);
    const sign = sunSignAt(sunset);
    if (days.length) day = sign === month ? day + 1 : 1;
    month = sign;
    days.push({ date, weekday: weekdayOf(date), tamilMonth: month, tamilDay: day, tithi: tithiAt(sunrise), nakshatra: nakshatraAt(sunrise), nextNakshatra: nakshatraAt(nextSunrise) });
  }
  cache.set(key, days);
  return days;
}
