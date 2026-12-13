import { describe, expect, it } from 'vitest';
import { cosmicPosition } from './cosmos';
import { builtInTimeline, calendarLabel, dateOfYear, parseTimeline, vedicMoment, yearOfDate } from './timeline';

const chennai = { name: 'Chennai', lat: 13.0827, lon: 80.2707, elevation: 0, timeZone: 'Asia/Kolkata' };

describe('vedic moment', () => {
  it('agrees with the cosmic position for today', () => {
    const now = vedicMoment(yearOfDate('2026-07-01'));
    const cosmos = cosmicPosition('2026-07-01', chennai);
    expect(now.kalpaElapsed).toBe(cosmos.kalpaElapsed);
    expect(now.manvantara).toMatchObject({ number: 7, manu: 'Vaivasvata', mahayuga: 28, yuga: 'Kali Yuga', yearInYuga: 5127 });
    expect(now.era).toEqual({ kali: 5127, saka: 1948, samvatsara: 'Parabhava' });
  });

  it('lands each traditional boundary event at the start of its age', () => {
    const events = builtInTimeline(2026).events;
    const at = (name: string) => vedicMoment(events.find((e) => e.name.startsWith(name))!.year);
    for (const name of ['Krita', 'Treta', 'Dvapara', 'Kali Yuga begins']) {
      expect(at(name).manvantara, name).toMatchObject({ mahayuga: 28, yearInYuga: 0 });
    }
    expect(at('Vaivasvata').manvantara).toMatchObject({ number: 7, mahayuga: 1, yearInYuga: 0 });
    expect(at('Next Manvantara').manvantara).toMatchObject({ number: 8, mahayuga: 1, yearInYuga: 0 });
    expect(at('The present kalpa ends').inNight).toBe(true);
  });

  it('places the formation of the Earth in the night before this kalpa', () => {
    const earth = vedicMoment(2026 - 4_540_000_000);
    expect(earth).toMatchObject({ inNight: true, kalpa: -1, manvantara: null, era: null });
  });
});

describe('timeline data', () => {
  it('names years near and far', () => {
    expect(calendarLabel(-3101 + 0.5, 2026)).toBe('3102 BCE');
    expect(calendarLabel(2026 - 66_000_000, 2026)).toBe('66 million years ago');
    expect(calendarLabel(2026 + 1_000_000_000, 2026)).toBe('1 billion years from now');
  });

  it('offers day dates only where they are computed', () => {
    expect(dateOfYear(yearOfDate('1947-08-15'))).toBe('1947-08-15');
    expect(dateOfYear(-500)).toBeNull();
  });

  it('explains a bad event', () => {
    expect(() => parseTimeline('events: [{ name: X, ce: 1, ago: 2 }]', 2026)).toThrow('X: give a name');
    expect(parseTimeline("events: [{ name: D, date: '2000-01-01' }]", 2026).events[0]!.date).toBe('2000-01-01');
  });
});
