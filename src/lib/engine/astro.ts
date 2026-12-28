/**
 * Sidereal (Lahiri) astronomy on top of astronomy-engine (MIT). Drik ganita:
 * every value comes from the observed positions of the Sun, Moon and planets.
 */
import { AstroTime, Body, Ecliptic, EclipticGeoMoon, GeoVector, Observer, SearchMoonPhase, SearchRiseSet, SiderealTime, SunPosition, e_tilt } from 'astronomy-engine';
import { LUNAR_MONTHS } from './names';

/** A place on Earth where the panchangam is reckoned. */
export interface Place { name: string; lat: number; lon: number; elevation: number; timeZone: string }

const DAY = 86_400_000;
const NAKSHATRA_SPAN = 360 / 27;
const RAD = Math.PI / 180;

/** Normalise an angle to [0, 360). */
export const norm = (deg: number): number => ((deg % 360) + 360) % 360;

/** Julian centuries (TT) since J2000. */
const centuries = (t: Date): number => new AstroTime(t).tt / 36525;

/** Mean Lahiri ayanamsha in degrees. */
export function ayanamsha(t: Date): number {
  const T = centuries(t);
  return 23.857092 + 1.396971 * T + 0.000309 * T * T;
}

/** Convert a true-equinox-of-date longitude to a sidereal longitude. */
function sidereal(t: Date, trueLongitude: number): number {
  return norm(trueLongitude - ayanamsha(t) - e_tilt(new AstroTime(t)).dpsi / 3600);
}

export const sunLongitude = (t: Date): number => sidereal(t, SunPosition(t).elon);
export const moonLongitude = (t: Date): number => sidereal(t, EclipticGeoMoon(t).lon);

/** Sidereal longitude of a planet as seen from Earth. */
export function planetLongitude(body: Body, t: Date): number {
  return sidereal(t, Ecliptic(GeoVector(body, t, true)).elon);
}

/** Sidereal longitude of the mean lunar node (Rahu). */
export function rahuLongitude(t: Date): number {
  const T = centuries(t);
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - ayanamsha(t));
}

/** Sidereal longitude of the ascendant at a place. */
export function ascendant(t: Date, place: Place): number {
  const ramc = norm(SiderealTime(t) * 15 + place.lon) * RAD;
  const eps = e_tilt(new AstroTime(t)).tobl * RAD;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(place.lat * RAD) * Math.sin(eps)));
  return sidereal(t, asc / RAD);
}

/** Moon minus Sun, in degrees. Independent of the ayanamsha. */
export const elongation = (t: Date): number => norm(EclipticGeoMoon(t).lon - SunPosition(t).elon);
export const tithiAt = (t: Date): number => Math.floor(elongation(t) / 12) + 1;
export const karanaAt = (t: Date): number => Math.floor(elongation(t) / 6) + 1;
export const nakshatraAt = (t: Date): number => Math.floor(moonLongitude(t) / NAKSHATRA_SPAN) + 1;
export const padaAt = (longitude: number): number => Math.floor((longitude % NAKSHATRA_SPAN) / (NAKSHATRA_SPAN / 4)) + 1;
export const yogaAt = (t: Date): number => Math.floor(norm(sunLongitude(t) + moonLongitude(t)) / NAKSHATRA_SPAN) + 1;
export const sunSignAt = (t: Date): number => Math.floor(sunLongitude(t) / 30);

/**
 * First instant after `from` at which `value` changes.
 * @param value Piecewise-constant function of time.
 * @param from Start instant.
 * @param maxDays Longest search.
 */
export function nextChange(value: (t: Date) => number, from: Date, maxDays = 3): Date {
  const current = value(from);
  let lo = from.getTime();
  let hi = lo;
  while (value(new Date(hi)) === current) {
    lo = hi;
    hi += DAY / 8;
    if (hi - from.getTime() > maxDays * DAY) throw new Error('No change found');
  }
  while (hi - lo > 1000) {
    const mid = (lo + hi) / 2;
    if (value(new Date(mid)) === current) lo = mid;
    else hi = mid;
  }
  return new Date(hi);
}

/** Next rising (+1) or setting (-1) of the Sun after an instant. */
export function sunEvent(place: Place, direction: 1 | -1, after: Date): Date {
  const found = SearchRiseSet(Body.Sun, new Observer(place.lat, place.lon, place.elevation), direction, after, 2);
  if (!found) throw new Error(`The Sun does not rise or set at ${place.name} on this day`);
  return found.date;
}

/**
 * Next rising (+1) or setting (-1) of the Moon between two instants. The Moon
 * rises and sets about 50 minutes later each day, so some days have none.
 */
export function moonEvent(place: Place, direction: 1 | -1, after: Date, before: Date): Date | null {
  const days = (before.getTime() - after.getTime()) / DAY;
  const found = SearchRiseSet(Body.Moon, new Observer(place.lat, place.lon, place.elevation), direction, after, days);
  return found && found.date < before ? found.date : null;
}

/** Instant at which the Moon-Sun elongation next reaches `angle`, searching from `after`. */
export function phaseAfter(angle: number, after: Date, limitDays = 35): Date {
  const found = SearchMoonPhase(norm(angle), after, limitDays);
  if (!found) throw new Error('Lunar phase not found');
  return found.date;
}

/** Amanta lunar month containing an instant. */
export interface LunarMonth { index: number; name: string; adhika: boolean; start: Date }

const newMoons = new Map<number, Date>();

/** The new moon at or before an instant. */
function previousNewMoon(t: Date): Date {
  const key = Math.floor((t.getTime() / DAY - 6) / 29.530588);
  for (const k of [key + 1, key, key - 1]) {
    let moon = newMoons.get(k);
    if (!moon) {
      moon = phaseAfter(0, new Date((k * 29.530588 + 6 - 10) * DAY), 40);
      newMoons.set(k, moon);
    }
    if (moon <= t) return moon;
  }
  return phaseAfter(0, new Date(t.getTime() - 31 * DAY));
}

/** Lunar month (new moon to new moon), flagging the intercalary (adhika) month. */
export function lunarMonth(t: Date): LunarMonth {
  const start = previousNewMoon(t);
  const end = phaseAfter(0, new Date(start.getTime() + 2 * DAY));
  const sign = sunSignAt(start);
  const index = (sign + 1) % 12;
  return { index, name: LUNAR_MONTHS[index] as string, adhika: sign === sunSignAt(end), start };
}
