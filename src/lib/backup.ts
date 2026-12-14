/**
 * Export and import of one profile. API keys are optional in the file, and the
 * whole file can be locked with a passphrase (PBKDF2 and AES-GCM).
 */
import { checkBaseUrl, type Place, type Provider } from './engine';
import { complete, newProfile, type Person, type Profile, type Reading } from './db';

const APP = 'surya-vadyaar';
const ROUNDS = 310_000;

interface Locked { app: typeof APP; version: 2; encrypted: { salt: string; iv: string; data: string } }

const toBase64 = (bytes: Uint8Array): string => {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
};
const fromBase64 = (text: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function keyFrom(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ROUNDS, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

/** The text of an export file. */
export async function exportProfile(profile: Profile, options: { includeKeys: boolean; passphrase: string }): Promise<string> {
  const copy: Profile = options.includeKeys ? profile : { ...profile, providers: profile.providers.map((p) => ({ ...p, apiKey: '' })) };
  const plain = JSON.stringify({ app: APP, version: 2, profile: copy }, null, 2);
  if (!options.passphrase) return plain;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(options.passphrase, salt), new TextEncoder().encode(plain));
  const locked: Locked = { app: APP, version: 2, encrypted: { salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(data)) } };
  return JSON.stringify(locked);
}

/** Thrown when a file is locked and no passphrase was given. */
export class PassphraseNeeded extends Error {
  constructor() {
    super('This file is locked. Enter its passphrase and choose the file again.');
  }
}

/** Check that a value has the shape of a saved person. */
export function isPerson(value: unknown): value is Person {
  const p = value as Partial<Person> | null;
  return !!p && typeof p.id === 'string' && typeof p.name === 'string' && /^(\d{4}-\d{2}-\d{2})?$/.test(p.birthDate ?? '?') && /^\d{2}:\d{2}$/.test(p.birthTime ?? '') && typeof p.place?.lat === 'number' && typeof p.place.lon === 'number' && typeof p.place.timeZone === 'string';
}

const isProvider = (value: unknown): value is Provider => {
  const p = value as Record<string, unknown> | null;
  return !!p && ['id', 'name', 'baseUrl', 'model', 'apiKey'].every((key) => typeof p[key] === 'string');
};

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

/**
 * Read an export file, including version 1 backups (people only).
 * @throws PassphraseNeeded for a locked file, Error for anything unreadable.
 */
export async function importProfile(file: string, passphrase: string): Promise<Profile> {
  const bad = new Error('That file is not a SURYA VADYAAR profile.');
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(file) as Record<string, unknown>;
  } catch {
    throw bad;
  }
  if (data?.app !== APP) throw bad;
  const locked = (data as Partial<Locked>).encrypted;
  if (locked) {
    if (!passphrase) throw new PassphraseNeeded();
    try {
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(locked.iv) }, await keyFrom(passphrase, fromBase64(locked.salt)), fromBase64(locked.data));
      data = JSON.parse(new TextDecoder().decode(plain)) as Record<string, unknown>;
    } catch {
      throw new Error('Wrong passphrase, or the file is damaged.');
    }
  }
  if (data.version === 1) {
    if (!Array.isArray(data.profiles) || !data.profiles.every(isPerson)) throw bad;
    return complete({ ...newProfile('My family'), people: data.profiles, place: (data.place as Place | null) ?? null });
  }
  const p = data.profile as Partial<Profile> | undefined;
  if (!p || typeof p.id !== 'string' || typeof p.name !== 'string' || !Array.isArray(p.people) || !p.people.every(isPerson) || !Array.isArray(p.providers) || !p.providers.every(isProvider)) throw bad;
  const readings = Object.fromEntries(Object.entries(p.readings ?? {}).filter(([, r]) => typeof (r as Reading)?.text === 'string'));
  const anniversaries = Array.isArray(p.anniversaries) ? p.anniversaries.filter((a) => typeof a?.id === 'string' && typeof a.name === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.date ?? '')) : [];
  return complete({ id: p.id, name: p.name, people: p.people, providers: p.providers, providerId: text(p.providerId), readings, templatesYaml: text(p.templatesYaml), eventsYaml: text(p.eventsYaml), place: p.place ?? null, anniversaries });
}

const address = (url: string): string => {
  try {
    return checkBaseUrl(url);
  } catch {
    return url;
  }
};

/**
 * Keys to keep when an imported profile replaces one already here: only where
 * the file has none and the provider still points at the same address, so an
 * imported file can never redirect a stored key.
 */
export function keepKeys(incoming: Profile, existing: Profile): Profile {
  const providers = incoming.providers.map((p) => {
    const old = existing.providers.find((o) => o.id === p.id && address(o.baseUrl) === address(p.baseUrl));
    return !p.apiKey && old ? { ...p, apiKey: old.apiKey } : p;
  });
  return { ...incoming, providers };
}
