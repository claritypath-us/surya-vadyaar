/**
 * Read a KULA family tree (`.kula` bundle or its tree) into what Surya Vadyaar
 * needs: people with their Vedic roots and ritual records, and anniversaries.
 */
import type { Place } from './astro';
import { matchPlaces, type CityFile } from './cities';
import type { Anniversary, FamilyMember, Ritual } from './family';
import { emptyRoots, inheritRoots, recordedDetails, ROOT_FIELDS, type Recorded, type VedicRoots } from './roots';

/** A reading written for a person's chart. */
export interface KulaReading { text: string; model: string; date: string }

export interface KulaMember extends FamilyMember, VedicRoots {
  gender: string;
  /** Recorded details beyond lineage, such as notes or a chart link. */
  recorded: Recorded;
  birthDate: string; birthTime: string; deathDate: string; deathTime: string;
  timeKnown: boolean;
  /** Where they were born; the default place when it is not recognised. */
  place: Place;
  /** False when the birthplace was missing or not recognised. */
  placeKnown: boolean;
  placeText: string;
  deceased: boolean;
  reading: KulaReading | null;
}

export interface KulaTree { title: string; members: KulaMember[]; anniversaries: Anniversary[] }

interface RawEvent { date?: string; place?: string; geo?: { lat?: number; lon?: number; tz?: string } }
interface RawPerson {
  id: string; uid?: string; gender?: string; living?: boolean; hidden?: boolean;
  name?: { display?: string };
  birth?: RawEvent | null; death?: RawEvent | null;
  vedic?: Record<string, unknown> | null;
  ritual?: Record<string, unknown> | null;
}
interface RawFamily { id?: string; father?: string | null; mother?: string | null; children?: string[]; marriage?: string | { date?: string } | null }

/** Where days are reckoned when nothing better is known. */
export const DEFAULT_RITUAL_PLACE: Place = { name: 'Chennai, Tamil Nadu, India', lat: 13.0878, lon: 80.2785, elevation: 0, timeZone: 'Asia/Kolkata' };

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Older spellings the city list knows under another name.
const RENAMED: Record<string, string> = {
  madras: 'chennai', bombay: 'mumbai', calcutta: 'kolkata', bangalore: 'bengaluru', trichy: 'tiruchirappalli',
  trivandrum: 'thiruvananthapuram', palghat: 'palakkad', cochin: 'kochi', tanjore: 'thanjavur', trichur: 'thrissur',
};

/**
 * Read a KULA date such as `14 Mar 1928` or `9 Sep 1955, 22:40` (also ISO).
 * @returns The ISO date and time, or null when the day is not known.
 */
export function parseKulaDate(text: string | undefined): { date: string; time: string } | null {
  const value = String(text ?? '').trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  const words = /^(\d{1,2})[\s-]+([A-Za-z]{3})[A-Za-z]*[\s-]+(\d{4})/.exec(value);
  let parts: [number, number, number];
  if (iso) parts = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (words) parts = [Number(words[3]), MONTHS.indexOf((words[2] as string).toLowerCase()) + 1, Number(words[1])];
  else return null;
  const [y, m, d] = parts;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (m < 1 || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  const clock = /(\d{1,2}):(\d{2})/.exec(value);
  const time = clock && Number(clock[1]) < 24 && Number(clock[2]) < 60 ? `${(clock[1] as string).padStart(2, '0')}:${clock[2]}` : '';
  return { date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, time };
}

/** Find a birthplace written as "Town", "Town, Country" or "Village, District, State, Country". */
export function findPlace(text: string, cities: CityFile): Place | null {
  const parts = text.split(',').map((p) => p.trim()).filter(Boolean).map((p) => RENAMED[p.toLowerCase()] ?? p);
  for (let start = 0; start < parts.length; start++) {
    const name = parts[start] as string;
    const rest = parts.slice(start + 1);
    // Narrow by everything after the name, then by the last part only, then not at all.
    for (const within of [rest.join(' '), rest.at(-1) ?? '', '']) {
      const [found] = matchPlaces(cities, within ? `${name}, ${within}` : name, 1);
      // A bare state or country name must not be mistaken for a town.
      if (found && (start === 0 || start < parts.length - 1)) return found;
    }
  }
  return null;
}

function placeOf(event: RawEvent | null | undefined, cities: CityFile | null): Place | null {
  const text = String(event?.place ?? '').trim();
  const geo = event?.geo;
  if (typeof geo?.lat === 'number' && typeof geo.lon === 'number' && geo.tz) return { name: text, lat: geo.lat, lon: geo.lon, elevation: 0, timeZone: geo.tz };
  return text && cities ? findPlace(text, cities) : null;
}

const text = (value: unknown): string => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '');

function ritualOf(raw: Record<string, unknown> | null | undefined): Ritual | null {
  if (!raw) return null;
  const at = raw.location as { name?: string; latitude?: number; longitude?: number; elevation_m?: number; timezone?: string } | undefined;
  return {
    birthTime: text(raw.birth_time) || undefined, deathTime: text(raw.death_time) || undefined,
    birthNakshatra: text(raw.birth_nakshatra) || undefined, birthMasa: text(raw.birth_masa) || undefined,
    deathTithi: text(raw.death_tithi) || undefined, deathPaksha: text(raw.death_paksha) || undefined, deathMasa: text(raw.death_masa) || undefined,
    include: raw.include === false ? false : undefined,
    place: typeof at?.latitude === 'number' && typeof at.longitude === 'number' && at.timezone
      ? { name: at.name ?? '', lat: at.latitude, lon: at.longitude, elevation: at.elevation_m ?? 0, timeZone: at.timezone } : undefined,
  };
}

function readingOf(vedic: Record<string, unknown>): KulaReading | null {
  const saved = vedic.reading as Partial<KulaReading> | undefined;
  if (saved?.text) return { text: text(saved.text), model: text(saved.model), date: text(saved.date) };
  const chart = vedic.chart as { commentary?: string; commentary_meta?: { model?: string; generated?: string } } | undefined;
  return chart?.commentary ? { text: chart.commentary, model: chart.commentary_meta?.model ?? '', date: chart.commentary_meta?.generated ?? '' } : null;
}

/**
 * Turn a parsed `.kula` file into people and anniversaries. Private (hidden)
 * people are left out, and blank lineage is inherited from the father.
 *
 * @param source A `.kula` bundle or its `tree`.
 * @param cities City list for birthplaces, or null to use only recorded coordinates.
 * @throws Error when the value is not a KULA tree.
 */
export function readKula(source: unknown, cities: CityFile | null): KulaTree {
  const root = source as { schema?: string; tree?: unknown } | null;
  const tree = (root?.schema === 'kula.bundle/1' ? root.tree : root) as { title?: string; people?: RawPerson[]; families?: RawFamily[] } | undefined;
  if (!Array.isArray(tree?.people) || !Array.isArray(tree.families)) throw new Error('That file is not a KULA tree.');
  const people = tree.people.filter((p) => p && typeof p.id === 'string').map((p) => ({ ...p, vedic: { ...p.vedic } }));
  inheritRoots(people, tree.families);
  const members = people.filter((p) => !p.hidden).map((p): KulaMember => {
    const birth = parseKulaDate(p.birth?.date);
    const death = parseKulaDate(p.death?.date);
    const place = placeOf(p.birth, cities);
    const roots = emptyRoots();
    for (const field of ROOT_FIELDS) roots[field.key] = text(p.vedic[field.kulaKey]);
    return {
      ...roots,
      recorded: recordedDetails(p.vedic),
      id: p.uid ?? p.id,
      name: p.name?.display?.trim() || 'Unnamed',
      gender: p.gender === 'M' ? 'Male' : p.gender === 'F' ? 'Female' : '',
      birthDate: birth?.date ?? '', birthTime: birth?.time || '12:00', timeKnown: Boolean(birth?.time),
      deathDate: death?.date ?? '', deathTime: death?.time ?? '',
      deceased: p.living === false || Boolean(p.death),
      place: place ?? DEFAULT_RITUAL_PLACE, placeKnown: Boolean(place), placeText: String(p.birth?.place ?? '').trim(),
      ritual: ritualOf(p.ritual),
      reading: readingOf(p.vedic),
    };
  });
  const byRawId = new Map(people.filter((p) => !p.hidden).map((p) => [p.id, p]));
  const anniversaries: Anniversary[] = [];
  for (const family of tree.families) {
    const couple = [byRawId.get(family.father ?? ''), byRawId.get(family.mother ?? '')];
    const married = parseKulaDate(typeof family.marriage === 'string' ? family.marriage : family.marriage?.date);
    if (!married || couple.some((p) => !p || p.living === false || p.death)) continue;
    const names = couple.map((p) => p?.name?.display?.trim().split(/\s+/)[0] ?? '');
    anniversaries.push({ id: family.id ?? `${family.father}-${family.mother}`, name: `${names.join(' & ')}: wedding anniversary`, date: married.date });
  }
  return { title: tree.title?.trim() || 'My family', members, anniversaries };
}
