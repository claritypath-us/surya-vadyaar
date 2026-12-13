import { afterEach, describe, expect, it, vi } from 'vitest';
import { castJatakam, readingMessages } from './engine';
import { checkBaseUrl, complete, PRESETS } from './llm';

const chennai = { name: 'Chennai', lat: 13.0827, lon: 80.2707, elevation: 0, timeZone: 'Asia/Kolkata' };
const reply = (status: number, body: unknown): void => void vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
afterEach(() => vi.unstubAllGlobals());

describe('reading prompt', () => {
  const chart = castJatakam('1990-05-20', '10:00', chennai);

  it('carries positions but not who, when or where', () => {
    const sent = JSON.stringify(readingMessages(chart, { gender: 'Female', timeKnown: true }));
    expect(sent).toContain('Janma nakshatra: Uttara Bhadrapada');
    expect(sent).toContain('house');
    for (const secret of ['1990', '10:00', 'Chennai', '13.08']) expect(sent).not.toContain(secret);
  });

  it('drops lagna and houses when the time is unknown', () => {
    const text = readingMessages(chart, { gender: '', timeKnown: false })[1]!.content;
    expect(text).not.toMatch(/Lagna:|house \d/);
  });
});

describe('provider calls', () => {
  it('returns the text without hidden reasoning', async () => {
    reply(200, { model: 'm', choices: [{ message: { content: '<think>x</think>Reading' } }] });
    await expect(complete(PRESETS[0]!, [])).resolves.toEqual({ text: 'Reading', model: 'm' });
  });

  it('explains a rate limit', async () => {
    reply(429, { error: { message: 'retry in 60 seconds' } });
    await expect(complete(PRESETS[0]!, [])).rejects.toThrow('limit reached: retry in 60 seconds');
  });

  it('refuses unencrypted remote addresses', () => {
    expect(() => checkBaseUrl('http://example.com/v1')).toThrow('https');
    expect(checkBaseUrl('http://localhost:11434/v1/')).toBe('http://localhost:11434/v1');
  });
});
