/** Daily panchangam and the auspicious/inauspicious periods of a day. */
import { elongation, karanaAt, lunarMonth, moonEvent, nakshatraAt, nextChange, sunEvent, sunSignAt, tithiAt, yogaAt, type LunarMonth, type Place } from './astro';
import { NAKSHATRAS, NAKSHATRAS_TAMIL, TAMIL_MONTHS, WEEKDAYS, YOGAS, karanaName, tithiName } from './names';
import { addDays, toInstant, weekdayOf } from './time';

/** A half-open period of time. */
export interface Span { start: Date; end: Date }

/** Sunrise, sunset and following sunrise of one civil day. */
export interface SunTimes { sunrise: Date; sunset: Date; nextSunrise: Date }

/** Moonrise and moonset of one Hindu day (sunrise to next sunrise); null when the day has none. */
export interface MoonTimes { moonrise: Date | null; moonset: Date | null }

const sunCache = new Map<string, SunTimes>();

/** Sun times of a civil date at a place. */
export function sunTimes(date: string, place: Place): SunTimes {
  const key = `${date}|${place.lat}|${place.lon}|${place.elevation}|${place.timeZone}`;
  let times = sunCache.get(key);
  if (!times) {
    const sunrise = sunEvent(place, 1, toInstant(date, '00:00', place.timeZone));
    const sunset = sunEvent(place, -1, sunrise);
    times = { sunrise, sunset, nextSunrise: sunEvent(place, 1, sunset) };
    sunCache.set(key, times);
  }
  return times;
}

/** Moonrise and moonset between a civil date's sunrise and the next. Either may fall after midnight. */
export function moonTimes(date: string, place: Place): MoonTimes {
  const { sunrise, nextSunrise } = sunTimes(date, place);
  return { moonrise: moonEvent(place, 1, sunrise, nextSunrise), moonset: moonEvent(place, -1, sunrise, nextSunrise) };
}

/**
 * Tamil solar month and day of a civil date. A sankranti before sunset makes
 * that day the first of the new month; after sunset, the next day is.
 */
export function tamilDate(date: string, place: Place): { month: number; day: number } {
  const month = sunSignAt(sunTimes(date, place).sunset);
  let day = 1;
  while (day < 33 && sunSignAt(sunTimes(addDays(date, -day), place).sunset) === month) day++;
  return { month, day };
}

// Which eighth of the daytime each period occupies, indexed by weekday from Sunday.
const RAHU = [8, 2, 7, 5, 6, 4, 3];
const YAMAGANDAM = [5, 4, 3, 2, 1, 7, 6];
const GULIKA = [7, 6, 5, 4, 3, 2, 1];

/** Rahu kalam, yamagandam, gulika kalam, abhijit muhurta and aparahna of a date. */
export function dayPeriods(date: string, place: Place): { rahu: Span; yamagandam: Span; gulika: Span; abhijit: Span; aparahna: Span } {
  const { sunrise, sunset } = sunTimes(date, place);
  const length = sunset.getTime() - sunrise.getTime();
  const part = (from: number, to: number, of: number): Span => ({ start: new Date(sunrise.getTime() + (length * from) / of), end: new Date(sunrise.getTime() + (length * to) / of) });
  const weekday = weekdayOf(date);
  const eighth = (table: number[]): Span => part((table[weekday] as number) - 1, table[weekday] as number, 8);
  return { rahu: eighth(RAHU), yamagandam: eighth(YAMAGANDAM), gulika: eighth(GULIKA), abhijit: part(7, 8, 15), aparahna: part(3, 4, 5) };
}

/** One limb of the panchangam: what prevails at sunrise and when it ends. */
export interface Limb { index: number; name: string; endsAt: Date }

/** The five limbs plus calendar context for one day. */
export interface DayPanchang extends MoonTimes {
  date: string; weekday: string; sunrise: Date; sunset: Date;
  tithi: Limb; nakshatra: Limb & { tamil: string }; yoga: Limb; karana: Limb;
  tamil: { month: number; monthName: string; day: number }; lunar: LunarMonth;
  periods: ReturnType<typeof dayPeriods>;
}

/** Compute the panchangam of a civil date at a place. */
export function dayPanchang(date: string, place: Place): DayPanchang {
  const { sunrise, sunset } = sunTimes(date, place);
  const limb = (value: (t: Date) => number, name: (i: number) => string): Limb => {
    const index = value(sunrise);
    return { index, name: name(index), endsAt: nextChange(value, sunrise) };
  };
  const nakshatra = limb(nakshatraAt, (i) => NAKSHATRAS[i - 1] as string);
  const tamil = tamilDate(date, place);
  return {
    date, weekday: WEEKDAYS[weekdayOf(date)] as string, sunrise, sunset, ...moonTimes(date, place),
    tithi: { ...limb(tithiAt, tithiName) },
    nakshatra: { ...nakshatra, tamil: NAKSHATRAS_TAMIL[nakshatra.index - 1] as string },
    yoga: limb(yogaAt, (i) => YOGAS[i - 1] as string),
    karana: limb(karanaAt, karanaName),
    tamil: { ...tamil, monthName: TAMIL_MONTHS[tamil.month] as string },
    lunar: lunarMonth(sunrise),
    periods: dayPeriods(date, place),
  };
}

export { elongation };
