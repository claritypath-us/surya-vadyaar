import { describe, expect, it } from 'vitest';
import { ascendant, type Place } from './astro';
import { janmaNakshatraDay, shraddhaDay, yearEvents } from './calendar';
import fixtures from './fixtures.json';
import { toIcs } from './ics';
import { castJatakam } from './jatakam';
import { dayPanchang } from './panchang';
import { toInstant } from './time';
import { yugaFor } from './yuga';

const chennai: Place = { name: 'Chennai', lat: 13.0827, lon: 80.2707, elevation: 0, timeZone: 'Asia/Kolkata' };

describe('against Swiss Ephemeris', () => {
  it('keeps every graha and the lagna within 2 arc minutes', () => {
    for (const fixture of fixtures) {
      const place: Place = { ...chennai, lat: fixture.lat, lon: fixture.lon, timeZone: 'UTC' };
      const chart = castJatakam(fixture.instant.slice(0, 10), fixture.instant.slice(11, 16), place);
      const actual = new Map([...chart.grahas, chart.lagna].map((p) => [p.code, p.longitude]));
      actual.set('La', ascendant(new Date(fixture.instant), place));
      for (const [code, expected] of Object.entries(fixture.longitudes)) {
        const difference = Math.abs(((actual.get(code)! - expected + 540) % 360) - 180);
        expect(difference, `${code} at ${fixture.instant}`).toBeLessThan(2 / 60);
      }
    }
  });
});

describe('time zones', () => {
  it('honours daylight saving', () => {
    expect(toInstant('2026-07-01', '12:00', 'America/New_York').toISOString()).toBe('2026-07-01T16:00:00.000Z');
    expect(toInstant('2026-01-01', '12:00', 'America/New_York').toISOString()).toBe('2026-01-01T17:00:00.000Z');
  });
});

describe('festivals in Chennai', () => {
  const dates = (year: number): Record<string, string> => Object.fromEntries(yearEvents(year, chennai).filter((e) => e.kind === 'festival').map((e) => [e.name, e.date]));

  it('matches published Drik dates for 2026', () => {
    expect(dates(2026)).toMatchObject({
      'Thai Pongal': '2026-01-14',
      'Puthandu (Tamil New Year)': '2026-04-14',
      'Garuda Panchami (Naga Panchami)': '2026-08-17',
      'Krishna Janmashtami': '2026-09-04',
      'Vinayaka Chaturthi': '2026-09-14',
      'Mahalaya Amavasai': '2026-10-10',
      'Deepavali (Naraka Chaturdashi)': '2026-11-08',
    });
  });

  it('matches published Drik dates for 2027', () => {
    expect(dates(2027)).toMatchObject({
      'Thai Pongal': '2027-01-15',
      'Vinayaka Chaturthi': '2027-09-04',
      'Mahalaya Amavasai': '2027-09-29',
      'Deepavali (Naraka Chaturdashi)': '2027-10-28',
    });
  });

  it('has 12 or 13 of each monthly observance', () => {
    const amavasai = yearEvents(2026, chennai).filter((e) => e.kind === 'amavasya');
    expect([12, 13]).toContain(amavasai.length);
    expect(amavasai.map((e) => e.date)).toContain('2026-11-08');
  });
});

describe('panchangam and personal days', () => {
  it('places Monday rahu kalam in the second eighth of the day', () => {
    const day = dayPanchang('2026-12-14', chennai);
    const eighth = (day.sunset.getTime() - day.sunrise.getTime()) / 8;
    expect(day.periods.rahu.start.getTime() - day.sunrise.getTime()).toBeCloseTo(eighth, -1);
    expect(day.tithi.endsAt.getTime()).toBeGreaterThan(day.sunrise.getTime());
  });

  it('finds a birth-star day and an annual thithi every year', () => {
    for (const year of [2026, 2027, 2028]) {
      expect(janmaNakshatraDay('Test', { date: '1990-05-20', time: '10:00' }, chennai, year, chennai)?.date).toMatch(`${year}-0`);
      expect(shraddhaDay('Test', { date: '2001-09-10' }, chennai, year, chennai)?.date).toMatch(`${year}-`);
    }
  });

  it('names the current yuga and year', () => {
    expect(yugaFor('2026-12-13', chennai)).toMatchObject({ yuga: 'Kali Yuga', kaliYear: 5127, sakaYear: 1948, samvatsara: 'Parabhava' });
  });

  it('counts the years elapsed in the kalpa', async () => {
    const { COSMOS, cosmicPosition } = await import('./cosmos');
    expect(cosmicPosition('2026-12-13', chennai).kalpaElapsed).toBe(1_972_949_127);
    const [mahayuga, manvantara, kalpa] = COSMOS.scales.map((s) => s.years) as [number, number, number];
    expect(manvantara).toBe(71 * mahayuga);
    expect(14 * manvantara + 15 * COSMOS.yugas[0]!.years).toBe(kalpa);
  });

  it('writes a well-formed calendar', () => {
    const ics = toIcs([{ date: '2026-12-31', name: 'A, B', kind: 'festival', detail: 'x' }], 'Test');
    expect(ics).toContain('SUMMARY:A\\, B');
    expect(ics).toContain('DTEND;VALUE=DATE:20270101');
  });
});

describe('ask', () => {
  const context = { place: chennai, today: '2026-12-13' };
  it('answers the example questions, including loose spelling', async () => {
    const { ask } = await import('./ask');
    expect(ask('when does ammavasya fall?', context)).toContain('Amavasai is next on');
    expect(ask('When is Garuda Panchami', context)).toContain('2027');
    expect(ask('what yuga are we in', context)).toContain('Kali Yuga');
    expect(ask('rahu kalam tomorrow', context)).toContain('14 December');
    expect(ask('hello', context)).toContain('I can answer');
  });
});
