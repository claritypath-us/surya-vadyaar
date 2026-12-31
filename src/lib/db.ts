/**
 * Everything the user saves stays in this browser's IndexedDB, grouped into
 * profiles. A profile holds its people, AI providers and keys, readings and
 * the user's own YAML, so it can be exported and imported as one thing.
 */
import { emptyRoots, type Anniversary, type Place, type Provider, type Recorded, type Ritual, type VedicRoots } from './engine';

/** A family member. `birthDate` is empty when only the death anniversary is known. */
export interface Person extends VedicRoots {
  /** Details carried over from KULA, such as notes or a chart link. */
  recorded?: Recorded;
  id: string; name: string; gender: string; birthDate: string; birthTime: string; timeKnown: boolean; place: Place;
  deathDate: string;
  deathTime?: string;
  /** Passed away, even if the date is not known. */
  deceased?: boolean;
  /** False when the birthplace is a stand-in for one that is unknown. */
  placeKnown?: boolean;
  /** Dates and tithis the family has recorded, used instead of computed ones. */
  ritual?: Ritual | null;
}
/** A saved AI narrative; `source` identifies the chart it was written from. */
export interface Reading { text: string; model: string; provider: string; date: string; source: string }
export interface Profile {
  id: string; name: string; people: Person[];
  providers: Provider[]; providerId: string;
  /** Saved readings by person id, newest first, at most `MAX_READINGS` each. */
  readings: Record<string, Reading[]>;
  templatesYaml: string; eventsYaml: string;
  place: Place | null;
  anniversaries?: Anniversary[];
}

/** How many AI narratives are kept for each person. */
export const MAX_READINGS = 3;

/**
 * `list` with `reading` first, dropping an older copy of the same text and
 * anything past `MAX_READINGS`.
 */
export const addReading = (list: Reading[] | undefined, reading: Reading): Reading[] =>
  [reading, ...(list ?? []).filter((r) => r.text !== reading.text)].slice(0, MAX_READINGS);

/** A profile with nothing in it. */
export const newProfile = (name: string): Profile => ({ id: crypto.randomUUID(), name, people: [], providers: [], providerId: '', readings: {}, templatesYaml: '', eventsYaml: '', place: null, anniversaries: [] });

/** Readings as lists: a profile saved with one reading per person gets a list of one. */
const keptReadings = (saved: unknown): Record<string, Reading[]> =>
  Object.fromEntries(Object.entries((saved ?? {}) as Record<string, Reading | Reading[]>)
    .map(([id, r]) => [id, (Array.isArray(r) ? r : [r]).filter((x) => typeof x?.text === 'string').slice(0, MAX_READINGS)] as const)
    .filter(([, list]) => list.length));

/** Profiles saved before a lineage field existed get it blank. */
export const complete = (profile: Profile): Profile => ({ ...profile, readings: keptReadings(profile.readings), anniversaries: profile.anniversaries ?? [], people: profile.people.map((p) => ({ ...emptyRoots(), ...p })) });

let opened: Promise<IDBDatabase> | undefined;

function database(): Promise<IDBDatabase> {
  return (opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('surya-vadyaar', 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      // `profiles` is the version 1 list of people, kept so it can be moved across.
      if (!db.objectStoreNames.contains('profiles')) db.createObjectStore('profiles', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings');
      if (!db.objectStoreNames.contains('households')) db.createObjectStore('households', { keyPath: 'id' });
    };
    request.onblocked = () => reject(new Error('Close other tabs of this app and reload.'));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
}

async function run<T>(store: string, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await database();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = action(transaction.objectStore(store));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
  });
}

const setting = <T>(key: string): Promise<T | undefined> => run('settings', 'readonly', (s) => s.get(key) as IDBRequest<T | undefined>);

export const listProfiles = (): Promise<Profile[]> => run('households', 'readonly', (s) => s.getAll() as IDBRequest<Profile[]>).then((all) => all.map(complete));
export const getProfile = (id: string): Promise<Profile | undefined> => run('households', 'readonly', (s) => s.get(id) as IDBRequest<Profile | undefined>).then((p) => p && complete(p));
export const putProfile = (profile: Profile): Promise<IDBValidKey> => run('households', 'readwrite', (s) => s.put(profile));
export const removeProfile = (id: string): Promise<undefined> => run('households', 'readwrite', (s) => s.delete(id));
export const loadPlace = async (): Promise<Place | null> => (await setting<Place>('place')) ?? null;
export const savePlace = (place: Place): Promise<IDBValidKey> => run('settings', 'readwrite', (s) => s.put(place, 'place'));

/** Move people, providers and readings saved by version 1 into a profile. */
export async function migrate(): Promise<void> {
  const people = await run('profiles', 'readonly', (s) => s.getAll() as IDBRequest<Person[]>);
  const llm = await setting<{ providers: Provider[]; activeId: string }>('llm');
  if (!people.length && !llm) return;
  const profile = newProfile('My family');
  profile.people = people;
  profile.providers = llm?.providers ?? [];
  profile.providerId = llm?.activeId ?? '';
  profile.place = await loadPlace();
  for (const person of people) {
    const reading = await setting<Reading>(`reading:${person.id}`);
    if (reading) profile.readings[person.id] = [reading];
  }
  await putProfile(profile);
  for (const person of people) await run('settings', 'readwrite', (s) => s.delete(`reading:${person.id}`));
  await run('settings', 'readwrite', (s) => s.delete('llm'));
  await run('profiles', 'readwrite', (s) => s.clear());
}

export const eraseAll = async (): Promise<void> => {
  for (const store of ['households', 'profiles', 'settings']) await run(store, 'readwrite', (s) => s.clear());
};
