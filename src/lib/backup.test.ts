import { describe, expect, it } from 'vitest';
import { exportProfile, importProfile, keepKeys, PassphraseNeeded } from './backup';
import { newProfile, type Profile } from './db';

const provider = { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'm', apiKey: 'test-key-not-real' };
const profile: Profile = { ...newProfile('Test'), providers: [provider], providerId: 'openai', templatesYaml: '- id: a' };

describe('profile files', () => {
  it('leaves keys out when asked', async () => {
    const file = await exportProfile(profile, { includeKeys: false, passphrase: '' });
    expect(file).not.toContain('test-key-not-real');
    expect((await importProfile(file, '')).templatesYaml).toBe('- id: a');
  });

  it('locks the whole file with a passphrase', async () => {
    const file = await exportProfile(profile, { includeKeys: true, passphrase: 'correct horse' });
    expect(file).not.toContain('test-key-not-real');
    await expect(importProfile(file, '')).rejects.toThrow(PassphraseNeeded);
    await expect(importProfile(file, 'wrong')).rejects.toThrow('Wrong passphrase');
    expect(await importProfile(file, 'correct horse')).toEqual(profile);
  });

  it('reads a version 1 backup and rejects other files', async () => {
    const old = await importProfile(JSON.stringify({ app: 'surya-vadyaar', version: 1, profiles: [], place: null }), '');
    expect(old.people).toEqual([]);
    await expect(importProfile('{"app":"other"}', '')).rejects.toThrow('not a SURYA VADYAAR');
  });

  it('never attaches a stored key to a different address', () => {
    const incoming = (baseUrl: string): Profile => ({ ...profile, providers: [{ ...provider, baseUrl, apiKey: '' }] });
    expect(keepKeys(incoming(provider.baseUrl), profile).providers[0]!.apiKey).toBe('test-key-not-real');
    expect(keepKeys(incoming('https://elsewhere.example/v1'), profile).providers[0]!.apiKey).toBe('');
  });
});

describe('readings', () => {
  const r = (text: string) => ({ text, model: 'm', provider: 'p', date: '2026-01-01', source: '' });

  it('keeps the newest three, without repeats', async () => {
    const { addReading } = await import('./db');
    let list = addReading(undefined, r('a'));
    for (const t of ['b', 'c', 'd', 'c']) list = addReading(list, r(t));
    expect(list.map((x) => x.text)).toEqual(['c', 'd', 'b']);
  });

  it('turns a single saved reading into a list', async () => {
    const { complete } = await import('./db');
    const old = { ...newProfile('x'), readings: { a: r('old') } } as unknown as Profile;
    expect(complete(old).readings['a']?.map((x) => x.text)).toEqual(['old']);
  });
});
