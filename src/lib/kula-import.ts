/**
 * Bring a KULA family tree into a profile, from a `.kula` file or from KULA
 * itself, which leaves the tree in this tab's session storage.
 */
import { complete, newProfile, type Person, type Profile } from './db';
import { readKula, type KulaMember, type KulaTree } from './engine';
import { loadCities } from './places';

const HANDOFF = 'surya-vadyaar-handoff';
const FOCUS = 'surya-vadyaar-focus';

export interface Handoff { tree: KulaTree; focus: string }

/** Read a parsed KULA file, finding birthplaces in the bundled city list. */
export async function readTree(source: unknown): Promise<KulaTree> {
  return readKula(source, await loadCities());
}

/** The tree KULA left for this tab, or null. */
export async function takeHandoff(): Promise<Handoff | null> {
  const raw = sessionStorage.getItem(HANDOFF);
  if (!raw) return null;
  try {
    const { tree, focus } = JSON.parse(raw) as { tree: unknown; focus?: string };
    return { tree: await readTree(tree), focus: focus ?? '' };
  } catch {
    sessionStorage.removeItem(HANDOFF);
    return null;
  }
}

export const clearHandoff = (): void => sessionStorage.removeItem(HANDOFF);

/** Ask the Jatakam page to open on a person. */
export const focusPerson = (id: string): void => sessionStorage.setItem(FOCUS, id);
export function takeFocus(): string {
  const id = sessionStorage.getItem(FOCUS) ?? '';
  sessionStorage.removeItem(FOCUS);
  return id;
}

function toPerson(member: KulaMember, old: Person | undefined): Person {
  const next: Person = {
    id: member.id, name: member.name, gender: member.gender,
    birthDate: member.birthDate, birthTime: member.birthTime, timeKnown: member.timeKnown,
    place: member.place, placeKnown: member.placeKnown,
    deathDate: member.deathDate, deathTime: member.deathTime, deceased: member.deceased, ritual: member.ritual ?? null,
    gotra: member.gotra, veda: member.veda, shakha: member.shakha, sutra: member.sutra, kulaDevata: member.kulaDevata,
    sampradaya: member.sampradaya, acharyaThirumaligai: member.acharyaThirumaligai, purvikam: member.purvikam, parvata: member.parvata,
    recorded: member.recorded,
  };
  if (!old) return next;
  // A birthplace chosen here stands when the tree's is not recognised.
  if (!next.placeKnown && old.placeKnown !== false) Object.assign(next, { place: old.place, placeKnown: true });
  // Anything typed here stands where the tree says nothing.
  for (const [key, value] of Object.entries(old)) if (value && !next[key as keyof Person]) Object.assign(next, { [key]: value });
  return next;
}

/**
 * The profile with a tree merged in: people and anniversaries are added or
 * updated by their KULA id, nothing is removed.
 * @param profile Profile to merge into, or null to create one named after the tree.
 */
export function mergeTree(profile: Profile | null, tree: KulaTree): Profile {
  const base = profile ?? newProfile(tree.title);
  const people = new Map(base.people.map((p) => [p.id, p]));
  const readings = { ...base.readings };
  for (const member of tree.members) {
    people.set(member.id, toPerson(member, people.get(member.id)));
    // An empty source marks a reading written from a chart this app did not cast.
    if (member.reading && !readings[member.id]?.length) readings[member.id] = [{ ...member.reading, provider: 'KULA', source: '' }];
  }
  const anniversaries = new Map([...(base.anniversaries ?? []), ...tree.anniversaries].map((a) => [a.id, a]));
  return complete({ ...base, people: [...people.values()], readings, anniversaries: [...anniversaries.values()] });
}
