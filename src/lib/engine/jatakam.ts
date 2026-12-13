/** Birth chart (jatakam). Name and gender never change the computation. */
import { Body } from 'astronomy-engine';
import { ascendant, lunarMonth, moonLongitude, norm, padaAt, planetLongitude, rahuLongitude, sunLongitude, tithiAt, type Place } from './astro';
import { NAKSHATRAS, NAKSHATRAS_TAMIL, RASHIS, TAMIL_MONTHS, WEEKDAYS, tithiName } from './names';
import { sunTimes, tamilDate } from './panchang';
import { addDays, toInstant, weekdayOf } from './time';

/** A graha (or the lagna) placed on the sidereal zodiac. */
export interface Position { code: string; name: string; longitude: number; rashi: number; degree: number; nakshatra: string; pada: number; retrograde: boolean }

export interface Jatakam {
  lagna: Position; grahas: Position[];
  rashi: string; nakshatra: string; nakshatraTamil: string; pada: number;
  tithi: string; vara: string; tamilMonth: string; tamilDay: number; lunarMonth: string;
}

const BODIES: [string, string, Body][] = [['Ma', 'Mars', Body.Mars], ['Me', 'Mercury', Body.Mercury], ['Ju', 'Jupiter', Body.Jupiter], ['Ve', 'Venus', Body.Venus], ['Sa', 'Saturn', Body.Saturn]];

function position(code: string, name: string, longitude: number, retrograde = false): Position {
  return { code, name, longitude, rashi: Math.floor(longitude / 30), degree: longitude % 30, nakshatra: NAKSHATRAS[Math.floor(longitude / (360 / 27))] as string, pada: padaAt(longitude), retrograde };
}

/**
 * Cast the chart for a birth.
 * @param date Birth date, YYYY-MM-DD, local to the birthplace.
 * @param time Birth time, HH:MM, local to the birthplace.
 * @param place Birthplace.
 */
export function castJatakam(date: string, time: string, place: Place): Jatakam {
  const t = toInstant(date, time, place.timeZone);
  const later = new Date(t.getTime() + 3_600_000);
  const rahu = rahuLongitude(t);
  const moon = position('Mo', 'Moon', moonLongitude(t));
  const grahas = [
    position('Su', 'Sun', sunLongitude(t)),
    moon,
    ...BODIES.map(([code, name, body]) => {
      const now = planetLongitude(body, t);
      return position(code, name, now, norm(planetLongitude(body, later) - now + 180) < 180);
    }),
    position('Ra', 'Rahu', rahu, true),
    position('Ke', 'Ketu', norm(rahu + 180), true),
  ];
  // The Vedic day runs sunrise to sunrise.
  const vedicDate = t < sunTimes(date, place).sunrise ? addDays(date, -1) : date;
  const tamil = tamilDate(vedicDate, place);
  const month = lunarMonth(t);
  const star = Math.floor(moon.longitude / (360 / 27));
  return {
    lagna: position('La', 'Lagna', ascendant(t, place)),
    grahas,
    rashi: RASHIS[moon.rashi] as string,
    nakshatra: moon.nakshatra,
    nakshatraTamil: NAKSHATRAS_TAMIL[star] as string,
    pada: moon.pada,
    tithi: tithiName(tithiAt(t)),
    vara: WEEKDAYS[weekdayOf(vedicDate)] as string,
    tamilMonth: TAMIL_MONTHS[tamil.month] as string,
    tamilDay: tamil.day,
    lunarMonth: `${month.adhika ? 'Adhika ' : ''}${month.name}`,
  };
}
