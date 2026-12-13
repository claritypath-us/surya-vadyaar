/** Everything the user saves stays in this browser's IndexedDB. */
import type { Place } from './engine';

export interface Profile {
  id: string; name: string; gender: string; birthDate: string; birthTime: string; timeKnown: boolean; place: Place;
  gotra: string; veda: string; sutra: string; kulaDevata: string; deathDate: string;
}
export interface Backup { app: 'surya-vadyaar'; version: 1; profiles: Profile[]; place: Place | null }

let opened: Promise<IDBDatabase> | undefined;

function database(): Promise<IDBDatabase> {
  return (opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('surya-vadyaar', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('profiles', { keyPath: 'id' });
      request.result.createObjectStore('settings');
    };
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

export const listProfiles = (): Promise<Profile[]> => run('profiles', 'readonly', (s) => s.getAll() as IDBRequest<Profile[]>);
export const saveProfile = (profile: Profile): Promise<IDBValidKey> => run('profiles', 'readwrite', (s) => s.put(profile));
export const deleteProfile = (id: string): Promise<undefined> => run('profiles', 'readwrite', (s) => s.delete(id));
export const loadPlace = async (): Promise<Place | null> => (await run('settings', 'readonly', (s) => s.get('place') as IDBRequest<Place | undefined>)) ?? null;
export const savePlace = (place: Place): Promise<IDBValidKey> => run('settings', 'readwrite', (s) => s.put(place, 'place'));

export const eraseAll = async (): Promise<void> => {
  await run('profiles', 'readwrite', (s) => s.clear());
  await run('settings', 'readwrite', (s) => s.clear());
};

/** Check that a value has the shape of a saved profile. */
export function isProfile(value: unknown): value is Profile {
  const p = value as Partial<Profile> | null;
  return !!p && typeof p.id === 'string' && typeof p.name === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.birthDate ?? '') && /^\d{2}:\d{2}$/.test(p.birthTime ?? '') && typeof p.place?.lat === 'number' && typeof p.place.lon === 'number' && typeof p.place.timeZone === 'string';
}
