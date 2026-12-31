import { recordedDetails } from './roots';
import { describe, expect, it } from 'vitest';
import type { Place } from './astro';
import type { CityFile } from './cities';
import { familyEvents, parseTithi, type FamilyMember } from './family';
import { DEFAULT_RITUAL_PLACE, findPlace, parseKulaDate, readKula } from './kula';
import { inheritRoots, pravaraFor, vedicRoots } from './roots';

const chennai: Place = DEFAULT_RITUAL_PLACE;
const cities: CityFile = { zones: ['Asia/Kolkata'], cities: [['Chennai', 'Tamil Nadu', 'India', 13.09, 80.28, 0], ['Madurai', 'Tamil Nadu', 'India', 9.92, 78.12, 0], ['Kerala', 'Elsewhere', 'Japan', 1, 1, 0]] };

describe('Vedic roots', () => {
  it('lists the whole lineage in traditional order, deriving the pravara', () => {
    const rows = vedicRoots({ gotra: 'Harita gotra', veda: 'Yajur', shakha: 'Krishna / Taittiriya', sutra: 'Apastamba', kulaDevata: 'Shasta' });
    expect(rows.map((r) => [r.label, r.value])).toEqual([
      ['Gotra', 'Harita'], ['Pravara', 'Angirasa, Ambarisha, Yuvanasva'], ['Pravara type', 'Tryarsheya'],
      ['Veda', 'Yajur'], ['Shakha', 'Krishna / Taittiriya'], ['Sutra', 'Apastamba'], ['Kula Devatha', 'Shasta'],
    ]);
    expect(rows.every((r) => r.help?.text)).toBe(true);
  });

  it("gives a wife exactly her husband's lineage, blanks included", () => {
    const people = [
      { id: 'father', vedic: { gotra: 'Kashyapa', veda: 'Sama' } },
      { id: 'wife', vedic: { veda: 'Rig', sutra: 'Apastamba', nakshatra: 'Rohini' } as Record<string, unknown> },
      { id: 'husband', vedic: { gotra: 'Harita', veda: 'Yajur' } },
    ];
    inheritRoots(people, [{ father: 'father', children: ['wife'] }, { father: 'husband', mother: 'wife' }]);
    expect(people[1]?.vedic).toEqual({ gotra: 'Harita', veda: 'Yajur', nakshatra: 'Rohini' });
  });

  it('does not invent a pravara', () => {
    expect(pravaraFor('Unknown')).toBeNull();
    expect(vedicRoots({ gotra: 'Unknown' }).map((r) => r.key)).toEqual(['gotra']);
    expect(pravaraFor('sreevatsa')?.type).toBe('Pancharsheya');
  });
});

describe('family days', () => {
  const living: FamilyMember = { id: 'a', name: 'Test', birthDate: '2000-02-29', birthTime: '10:00' };
  const departed: FamilyMember = { id: 'b', name: 'Elder', birthDate: '1920-01-01', deathDate: '2001-09-10' };

  it('gives the living a birthday and birth star, the departed an annual thithi', () => {
    const events = familyEvents(2027, [living, departed], chennai, [{ id: 'f', name: 'A & B: wedding anniversary', date: '2010-06-05' }]);
    expect(events.map((e) => e.kind).sort()).toEqual(['anniversary', 'birthday', 'janma', 'shraddha']);
    expect(events.find((e) => e.kind === 'birthday')?.date).toBe('2027-02-28');
    expect(events.find((e) => e.kind === 'anniversary')?.detail).toBe('17 years');
  });

  it('gives nothing for a departed person with no date, or one left out', () => {
    expect(familyEvents(2027, [{ id: 'c', name: 'C', birthDate: '1900-01-01', deceased: true }, { ...living, ritual: { include: false } }], chennai)).toEqual([]);
  });

  it('follows a recorded tithi', () => {
    expect(parseTithi('Dvitiya', 'Krishna')).toBe(17);
    expect(parseTithi('Sukla Panchami')).toBe(5);
    expect(parseTithi('Amavasai')).toBe(30);
    const [event] = familyEvents(2027, [{ ...departed, ritual: { deathTithi: 'Dwitiya', deathPaksha: 'Krishna', deathMasa: 'Magha' } }], chennai);
    expect(event?.detail).toBe('Krishna Dwitiya in Magha month');
    expect(event?.date).toMatch(/^2027-0[23]-/);
  });
});

describe('reading a KULA tree', () => {
  const tree = {
    title: 'Sample',
    people: [
      { id: 'P1', gender: 'M', name: { display: 'Arjun Sample' }, birth: { date: '14 Mar 1970', place: 'Madurai, India' }, vedic: { gotra: 'Harita', veda: 'Yajur', kula_devatha: 'Shasta' } },
      { id: 'P2', gender: 'F', name: { display: 'Meena Sample' }, birth: { date: '1975', place: 'Nowhere, Kerala' } },
      { id: 'P3', name: { display: 'Kid Sample' }, birth: { date: '9 Sep 2005, 22:40', place: 'Madras' } },
      { id: 'P4', hidden: true, name: { display: 'Private' } },
    ],
    families: [{ id: 'F1', father: 'P1', mother: 'P2', children: ['P3', 'P4'], marriage: '10 Jun 2000' }],
  };

  it('brings across people, inherited roots and anniversaries', () => {
    const read = readKula({ schema: 'kula.bundle/1', tree }, cities);
    expect(read.members.map((m) => m.id)).toEqual(['P1', 'P2', 'P3']);
    const [, wife, child] = read.members;
    expect(wife).toMatchObject({ gotra: 'Harita', birthDate: '', placeKnown: false });
    expect(child).toMatchObject({ gotra: 'Harita', kulaDevata: 'Shasta', birthDate: '2005-09-09', birthTime: '22:40', timeKnown: true, placeKnown: true });
    expect(child?.place.name).toContain('Chennai');
    expect(read.anniversaries).toEqual([{ id: 'F1', name: 'Arjun & Meena: wedding anniversary', date: '2000-06-10' }]);
  });

  it('reads dates and places cautiously', () => {
    expect(parseKulaDate('1933')).toBeNull();
    expect(parseKulaDate('31 Feb 1990')).toBeNull();
    expect(parseKulaDate('Jan-1/1895 0:00')).toBeNull();
    expect(findPlace('Some Village, Kerala', cities)).toBeNull();
    expect(() => readKula({}, cities)).toThrow('not a KULA tree');
  });
});

describe('recorded Vedic details', () => {
  it('shows them after the lineage and links only web addresses', () => {
    const recorded = recordedDetails({ gotra: 'Kashyapa', notes: 'Kept by the family', chart_url: 'javascript:alert(1)', reading: 'x' });
    expect(recorded).toEqual({ notes: 'Kept by the family', chart_url: 'javascript:alert(1)' });
    expect(vedicRoots({ recorded }).map((r) => r.key)).toEqual(['notes']);
    expect(vedicRoots({ recorded: { chart_url: 'https://example.org/c' } })[0]?.href).toBe('https://example.org/c');
  });
});
