import { afterEach, describe, expect, it, vi } from 'vitest';
import { castJatakam } from './jatakam';
import { buildMessages, chartFacts, parseTemplates, templatesFor, TEMPLATES } from './prompts';
import { checkBaseUrl, complete, PRESETS } from './llm';

const chennai = { name: 'Chennai', lat: 13.0827, lon: 80.2707, elevation: 0, timeZone: 'Asia/Kolkata' };
const reply = (status: number, body: unknown): void => void vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
afterEach(() => vi.unstubAllGlobals());

describe('prompts', () => {
  const chart = castJatakam('1990-05-20', '10:00', chennai);

  it('carries positions but not who, when or where, in every jatakam template', () => {
    for (const template of templatesFor('jatakam')) {
      const sent = JSON.stringify(buildMessages(template, { chart: chartFacts(chart, { gender: 'Female', timeKnown: true }) }));
      expect(sent).toContain('Janma nakshatra: Uttara Bhadrapada');
      expect(sent).toContain('house');
      for (const secret of ['1990', '10:00', 'Chennai', '13.08']) expect(sent).not.toContain(secret);
    }
  });

  it('drops lagna and houses when the time is unknown', () => {
    expect(chartFacts(chart, { gender: '', timeKnown: false })).not.toMatch(/Lagna:|house \d/);
  });

  it('appends data a template forgot', () => {
    const [, user] = buildMessages({ ...TEMPLATES[0]!, prompt: 'Just say hello' }, { chart: 'CHART' });
    expect(user.content).toBe('Just say hello\n\nCHART');
  });

  it('lets a user template replace a built-in one and reports a broken one', () => {
    const mine = parseTemplates('- { id: light, name: Mine, for: jatakam, system: s, prompt: p }');
    expect(templatesFor('jatakam', mine).find((t) => t.id === 'light')!.name).toBe('Mine');
    expect(() => parseTemplates('- { id: x }')).toThrow('Template 1');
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
