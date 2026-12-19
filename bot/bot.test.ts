import { describe, expect, it } from 'vitest';
import { parseConfig } from './config';
import { converse, expandShortcut, type FindPlaces, type UserState } from './converse';
import configText from './bot.yml?raw';
import { hmacHex, incomingMessages, validSignature } from './whatsapp';

const config = parseConfig(configText);
const now = new Date('2026-12-13T03:00:00Z');
const salem = { name: 'Salem, Tamil Nadu, India', lat: 11.65, lon: 78.16, elevation: 0, timeZone: 'Asia/Kolkata' };
const find: FindPlaces = async (query) => (query.startsWith('Salem') ? [salem] : []);
const say = (text: string, state: UserState = {}) => converse(text, state, config, now, find);

describe('bot.yml', () => {
  it('names the entry that is wrong', () => {
    expect(() => parseConfig(configText.replace('menu: |', 'menuu: |'))).toThrow('"menu"');
  });

  it('has only shortcuts the bot understands', async () => {
    for (const key of Object.keys(config.shortcuts)) {
      expect((await say(key)).reply.text, key).not.toContain(config.unknown);
    }
  });
});

describe('converse', () => {
  it('greets by time of day, with the logo and no stray gap for an empty name', async () => {
    const { reply } = await say('Hi!');
    expect(reply.imageUrl).toBe(config.logo_url);
    expect(reply.text.startsWith('Suprabhatam.')).toBe(true);
  });

  it('remembers a name and a city, and forgets both', async () => {
    const named = await say('name Lakshmi');
    expect(named.state).toEqual({ name: 'Lakshmi' });
    const moved = await say('city Salem, Tamil', named.state ?? {});
    expect(moved.state).toEqual({ name: 'Lakshmi', place: salem });
    expect((await say('namaskaram', moved.state ?? {})).reply.text).toContain('Suprabhatam Lakshmi.');
    expect((await say('forget', moved.state ?? {})).state).toBeNull();
    expect((await say('city Atlantis')).reply.text).toBe(config.city_unknown);
  });

  it('expands shortcuts, with a day after them', async () => {
    expect(expandShortcut('RK tomorrow', config.shortcuts)).toBe('rahu kalam tomorrow');
    expect((await say('rk tomorrow')).reply.text).toContain('Monday, 14 December 2026 in Chennai');
    expect((await say('1')).reply.text).toContain('Rahu kalam');
  });

  it('suggests setting a city only until one is set', async () => {
    expect((await say('p')).reply.text).toContain('for your own city');
    expect((await say('p', { place: salem })).reply.text).not.toContain('for your own city');
  });

  it('points jatakam questions to the app and admits what it cannot answer', async () => {
    expect((await say('my horoscope')).reply.text).toContain(config.app_url);
    expect((await say('lottery numbers')).reply.text).toBe(config.unknown);
  });
});

describe('webhook', () => {
  it('accepts only Meta-signed bodies', async () => {
    const header = `sha256=${await hmacHex('secret', '{}')}`;
    expect(await validSignature('{}', header, 'secret')).toBe(true);
    expect(await validSignature('{ }', header, 'secret')).toBe(false);
    expect(await validSignature('{}', null, 'secret')).toBe(false);
  });

  it('reads text messages and skips receipts', () => {
    const value = { metadata: { phone_number_id: '42' }, messages: [{ id: 'a', from: '15550100', type: 'text', text: { body: 'rk' } }, { id: 'b', from: '15550100', type: 'image' }] };
    expect(incomingMessages({ entry: [{ changes: [{ value }, { value: { metadata: value.metadata } }] }] })).toEqual([{ id: 'a', from: '15550100', text: 'rk', phoneNumberId: '42' }]);
  });
});
