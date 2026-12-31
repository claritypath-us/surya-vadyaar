/**
 * Vedic roots: gotra, pravara, Veda, shakha, sutra, kula devatha and the rest
 * of a family's lineage. Pravara is always derived from the gotra and never
 * stored, so the two cannot disagree. New gotras belong in roots.json.
 */
import catalogue from './roots.json';

/** The lineage a family records about a person. Every field is free text. */
export interface VedicRoots {
  gotra: string; veda: string; shakha: string; sutra: string; kulaDevata: string;
  sampradaya: string; acharyaThirumaligai: string; purvikam: string; parvata: string;
}

export type RootKey = keyof VedicRoots;

/** One recordable field: its name here, its name in a `.kula` file and common values. */
export interface RootField { key: RootKey; kulaKey: string; label: string; suggestions: readonly string[] }

/** Explanation shown behind a field. */
export interface RootHelp { title: string; text: string; source: string }

/** A gotra and the pravara recited with it. */
export interface Pravara { display: string; rishis: string[]; type: string; about: string; source: string }

/** One line of a person's Vedic roots, ready to show. */
export interface RootRow { key: string; label: string; value: string; help: RootHelp | null; href?: string }

/** Details a family writes down beyond lineage, kept as recorded and keyed as in a `.kula` file. */
export type Recorded = Record<string, string>;

const RECORDED_LABELS: Readonly<Recorded> = {
  rashi: 'Rashi', nakshatra: 'Nakshatra', pada: 'Pada', birth_time: 'Birth time',
  birth_place: 'Vedic birth place', chart_url: 'Birth chart', notes: 'Notes',
};

/** Keys of a `vedic` block that are not recorded details. */
const NOT_RECORDED = new Set(['pravara', 'chart', 'reading']);

/**
 * The recorded details of a `vedic` block: everything that is not lineage.
 * @param vedic A person's `vedic` block.
 * @returns Non-blank details, keyed as in the file.
 */
export function recordedDetails(vedic: Record<string, unknown>): Recorded {
  const lineage = new Set(ROOT_FIELDS.map((f) => f.kulaKey));
  const found: Recorded = {};
  for (const [key, value] of Object.entries(vedic)) {
    if (lineage.has(key) || NOT_RECORDED.has(key) || (typeof value !== 'string' && typeof value !== 'number')) continue;
    if (String(value).trim()) found[key] = String(value).trim();
  }
  return found;
}

/** Rows for recorded details: known ones first, in their usual order. */
function recordedRows(recorded: Recorded): RootRow[] {
  const known = Object.keys(RECORDED_LABELS);
  const keys = [...known.filter((k) => recorded[k]), ...Object.keys(recorded).filter((k) => !known.includes(k))];
  return keys.flatMap((key): RootRow[] => {
    const value = String(recorded[key] ?? '').trim();
    if (!value) return [];
    const label = RECORDED_LABELS[key] ?? key.replace(/[_.]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    if (key !== 'chart_url') return [{ key, label, value, help: rootHelp(key) }];
    // Only a web address is safe to link; anything else is left out.
    return /^https?:\/\//i.test(value) ? [{ key, label, value: 'View chart', help: rootHelp(key), href: value }] : [];
  });
}

interface Concept { title: string; text: string; source: string }
interface GotraEntry { display: string; aliases: string[]; pravara: string[]; type: string; about: string; source: string }

const CONCEPTS = catalogue.concepts as Record<string, Concept>;
const GOTRAS = catalogue.gotras as Record<string, GotraEntry>;

export const ROOTS_DISCLAIMER: string = catalogue.disclaimer;

export const ROOT_FIELDS: readonly RootField[] = [
  { key: 'gotra', kulaKey: 'gotra', label: 'Gotra', suggestions: Object.values(GOTRAS).map((g) => g.display) },
  { key: 'veda', kulaKey: 'veda', label: 'Veda', suggestions: ['Rig', 'Yajur', 'Sama', 'Atharva'] },
  { key: 'shakha', kulaKey: 'shakha', label: 'Shakha', suggestions: ['Krishna / Taittiriya', 'Shukla / Kanva', 'Shukla / Madhyandina', 'Shakala', 'Kauthuma', 'Jaiminiya', 'Shaunaka'] },
  { key: 'sutra', kulaKey: 'sutra', label: 'Sutra', suggestions: ['Apastamba', 'Bodhayana', 'Ashvalayana', 'Drahyayana', 'Katyayana', 'Hiranyakeshi', 'Vaikhanasa'] },
  { key: 'kulaDevata', kulaKey: 'kula_devatha', label: 'Kula Devatha', suggestions: ['Shasta', 'Venkateswara', 'Murugan', 'Amman'] },
  { key: 'sampradaya', kulaKey: 'sampradaya', label: 'Sampradaya', suggestions: ['Smarta', 'Vadakalai', 'Thenkalai', 'Madhva'] },
  { key: 'acharyaThirumaligai', kulaKey: 'acharya_thirumaligai', label: 'Acharya Thirumaligai', suggestions: [] },
  { key: 'purvikam', kulaKey: 'purvikam', label: 'Purvikam', suggestions: [] },
  { key: 'parvata', kulaKey: 'parvata', label: 'Parvata', suggestions: [] },
];

/** Roots with every field blank. */
export const emptyRoots = (): VedicRoots => ({ gotra: '', veda: '', shakha: '', sutra: '', kulaDevata: '', sampradaya: '', acharyaThirumaligai: '', purvikam: '', parvata: '' });

/** Compare gotra names ignoring case, accents, spacing and a trailing "gotra". */
export function normalizeGotra(value: unknown): string {
  return String(value ?? '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '').replace(/gotra$/, '');
}

const ALIASES = new Map<string, GotraEntry>(
  Object.entries(GOTRAS).flatMap(([key, entry]) => [key, entry.display, ...entry.aliases].map((name) => [normalizeGotra(name), entry] as const)),
);

/**
 * The pravara of a gotra.
 * @param gotra Gotra as the family writes it.
 * @returns The pravara, or null when the gotra is blank or not in the catalogue.
 */
export function pravaraFor(gotra: string): Pravara | null {
  const entry = ALIASES.get(normalizeGotra(gotra));
  return entry ? { display: entry.display, rishis: [...entry.pravara], type: entry.type, about: entry.about, source: entry.source } : null;
}

/** The explanation of a term, or null when there is none. */
export function rootHelp(key: string, extra = '', source = ''): RootHelp | null {
  const concept = CONCEPTS[key];
  if (!concept) return null;
  return { title: concept.title, text: [concept.text, extra].filter(Boolean).join(' '), source: source || concept.source };
}

/**
 * The rows of a person's Vedic roots in the traditional order: gotra, pravara,
 * pravara type, then the remaining lineage fields and any recorded details.
 */
export function vedicRoots(roots: Partial<VedicRoots> & { recorded?: Recorded }): RootRow[] {
  const rows: RootRow[] = [];
  for (const field of ROOT_FIELDS) {
    const value = String(roots[field.key] ?? '').trim();
    if (!value) continue;
    if (field.key !== 'gotra') {
      rows.push({ key: field.kulaKey, label: field.label, value, help: rootHelp(field.kulaKey) });
      continue;
    }
    const pravara = pravaraFor(value);
    rows.push({ key: 'gotra', label: 'Gotra', value: pravara?.display ?? value, help: rootHelp('gotra', pravara?.about, pravara?.source) });
    if (!pravara) continue;
    rows.push({ key: 'pravara', label: 'Pravara', value: pravara.rishis.join(', '), help: rootHelp('pravara') });
    rows.push({ key: 'pravara_type', label: 'Pravara type', value: pravara.type, help: rootHelp(pravara.type.toLowerCase()) });
  }
  return [...rows, ...recordedRows(roots.recorded ?? {})];
}

/** A person and family as far as lineage is concerned (the `.kula` shape). */
export interface LineagePerson { id: string; vedic?: Record<string, unknown> | null }
export interface LineageFamily { father?: string | null; mother?: string | null; children?: string[] }

const INHERITED = ['gotra', 'veda', 'shakha', 'sutra', 'kula_devatha'] as const;

/**
 * Fill in paternal lineage: a child takes the father's gotra, Veda, shakha,
 * sutra and kula devatha where none is recorded, and a wife takes her
 * husband's, blanks included. Changes the people in place.
 */
export function inheritRoots(people: LineagePerson[], families: LineageFamily[]): void {
  const byId = new Map(people.map((p) => [p.id, p]));
  const fatherOf = new Map<string, string>();
  for (const family of families) {
    if (family.father) for (const child of family.children ?? []) fatherOf.set(child, family.father);
  }
  const text = (person: LineagePerson | undefined, field: string): string => String(person?.vedic?.[field] ?? '').trim();
  const set = (person: LineagePerson, field: string, value: string): void => {
    person.vedic = { ...person.vedic, [field]: value };
  };
  for (const person of people) {
    for (const field of INHERITED) {
      const seen = new Set<string>();
      let at: string | undefined = person.id;
      while (at && !seen.has(at) && !text(byId.get(at), field)) {
        seen.add(at);
        at = fatherOf.get(at);
      }
      const value = at ? text(byId.get(at), field) : '';
      if (value && at !== person.id) set(person, field, value);
    }
  }
  // A married woman's lineage is her husband's, even where his is blank; her
  // nakshatra stays her own.
  for (const family of families) {
    const husband = byId.get(family.father ?? '');
    const wife = byId.get(family.mother ?? '');
    if (!husband || !wife) continue;
    for (const field of INHERITED) {
      const value = text(husband, field);
      if (value) set(wife, field, value);
      else if (wife.vedic) delete wife.vedic[field];
    }
  }
}
