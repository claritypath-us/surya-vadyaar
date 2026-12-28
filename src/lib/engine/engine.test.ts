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
  const dates = (year: number): Record<string, string> => Object.fromEntries(yearEvents(year, chennai).filter((e) => e.kind === 'festival' || e.kind === 'holiday').map((e) => [e.name, e.date]));

  it('matches published Drik dates for 2026', () => {
    expect(dates(2026)).toMatchObject({
      'Bhogi': '2026-01-13',
      'Thai Pongal': '2026-01-14',
      'Mattu Pongal': '2026-01-15',
      'Kaanum Pongal': '2026-01-16',
      'Thai Amavasai': '2026-01-18',
      'Thaipusam': '2026-02-01',
      'Maha Shivaratri': '2026-02-15',
      'Holika Dahan': '2026-03-03',
      'Holi': '2026-03-04',
      'Ugadi (Gudi Padwa)': '2026-03-19',
      'Sri Rama Navami': '2026-03-26',
      'Mahavir Jayanti': '2026-03-31',
      'Panguni Uthiram': '2026-04-01',
      'Puthandu (Tamil New Year)': '2026-04-14',
      'Akshaya Tritiya': '2026-04-19',
      'Buddha Purnima': '2026-05-01',
      'Vaikasi Visakam': '2026-05-30',
      'Guru Purnima': '2026-07-29',
      'Onam': '2026-08-26',
      'Raksha Bandhan': '2026-08-28',
      'Varalakshmi Vratam': '2026-08-21',
      'Garuda Panchami (Naga Panchami)': '2026-08-17',
      'Krishna Janmashtami': '2026-09-04',
      'Vinayaka Chaturthi': '2026-09-14',
      'Mahalaya Amavasai': '2026-10-10',
      'Navaratri begins': '2026-10-11',
      'Saraswati Puja (Ayudha Puja)': '2026-10-19',
      'Vijayadasami (Dussehra)': '2026-10-20',
      'Deepavali (Naraka Chaturdashi)': '2026-11-08',
      'Guru Nanak Jayanti': '2026-11-24',
      'Karthigai Deepam': '2026-11-24',
      'Vaikunta Ekadasi': '2026-12-20',
      'Republic Day': '2026-01-26',
      'Independence Day': '2026-08-15',
      'Christmas': '2026-12-25',
    });
  });

  it('matches published Drik dates for 2027', () => {
    expect(dates(2027)).toMatchObject({
      'Thai Pongal': '2027-01-15',
      'Thaipusam': '2027-01-22',
      'Thai Amavasai': '2027-02-06',
      'Maha Shivaratri': '2027-03-06',
      'Holi': '2027-03-22',
      'Panguni Uthiram': '2027-03-22',
      'Ugadi (Gudi Padwa)': '2027-04-07',
      'Sri Rama Navami': '2027-04-15',
      'Mahavir Jayanti': '2027-04-19',
      'Chitra Pournami': '2027-04-20',
      'Akshaya Tritiya': '2027-05-09',
      'Buddha Purnima': '2027-05-20',
      'Vaikasi Visakam': '2027-05-20',
      'Guru Purnima': '2027-07-18',
      'Aadi Amavasai': '2027-08-02',
      'Aadi Perukku': '2027-08-03',
      'Aadi Pooram': '2027-08-05',
      'Varalakshmi Vratam': '2027-08-13',
      'Raksha Bandhan': '2027-08-17',
      'Avani Avittam (Yajur Upakarma)': '2027-08-17',
      'Krishna Janmashtami': '2027-08-25',
      'Vinayaka Chaturthi': '2027-09-04',
      'Onam': '2027-09-12',
      'Mahalaya Amavasai': '2027-09-29',
      'Navaratri begins': '2027-09-30',
      'Vijayadasami (Dussehra)': '2027-10-09',
      'Deepavali (Naraka Chaturdashi)': '2027-10-28',
      'Skanda Sashti': '2027-11-04',
      'Guru Nanak Jayanti': '2027-11-14',
      'Karthigai Deepam': '2027-12-11',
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

  it('matches Swiss Ephemeris moonrise and moonset, including days without one', () => {
    const atlanta: Place = { name: 'Atlanta', lat: 33.7488, lon: -84.388, elevation: 0, timeZone: 'America/New_York' };
    const cases: [Place, string, string | null, string | null][] = [
      [chennai, '2026-12-14', '2026-12-14 10:15', '2026-12-14 22:08'],
      [chennai, '2026-12-17', '2026-12-17 12:05', '2026-12-18 00:30'],
      [chennai, '2026-12-23', '2026-12-23 17:04', null],
      [chennai, '2026-12-30', '2026-12-31 00:05', '2026-12-30 11:32'],
      [atlanta, '2026-12-23', '2026-12-23 17:08', null],
      [atlanta, '2026-12-27', '2026-12-27 22:04', '2026-12-27 10:39'],
    ];
    for (const [place, date, rise, set] of cases) {
      const day = dayPanchang(date, place);
      for (const [actual, expected] of [[day.moonrise, rise], [day.moonset, set]] as const) {
        if (!expected) {
          expect(actual, `${place.name} ${date}`).toBeNull();
          continue;
        }
        const [on, at] = expected.split(' ') as [string, string];
        const difference = Math.abs(actual!.getTime() - toInstant(on, at, place.timeZone).getTime());
        expect(difference, `${place.name} ${date}`).toBeLessThanOrEqual(120_000);
      }
    }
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
