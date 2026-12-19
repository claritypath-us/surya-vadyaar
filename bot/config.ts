/** Reads and checks `bot.yml`, so a bad edit fails the tests and not a chat. */
import { load } from 'js-yaml';
import type { Place } from '../src/lib/engine';

/** Single-line and multi-line texts the bot sends. */
const TEXTS = ['name', 'app_url', 'logo_url', 'address', 'welcome', 'thanks_reply', 'menu', 'sign_off', 'city_set', 'city_unknown', 'city_hint', 'name_set', 'forgotten', 'jatakam', 'unknown', 'error'] as const;

export type BotConfig = Record<(typeof TEXTS)[number], string> & {
  salutations: { morning: string; afternoon: string; evening: string };
  greetings: string[];
  thanks: string[];
  shortcuts: Record<string, string>;
  default_city: Place;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isWords = (value: unknown): value is string[] => Array.isArray(value) && value.every((v) => typeof v === 'string');

/**
 * Parse the bot's YAML.
 * @param text Contents of `bot.yml`.
 * @returns The checked configuration.
 * @throws Error naming the first entry that is missing or of the wrong kind.
 */
export function parseConfig(text: string): BotConfig {
  const data = load(text);
  if (!isRecord(data)) throw new Error('bot.yml must be a map of settings.');
  for (const key of TEXTS) if (typeof data[key] !== 'string') throw new Error(`bot.yml: "${key}" must be text.`);
  const { salutations, greetings, thanks, shortcuts, default_city: city } = data;
  if (!isRecord(salutations) || !['morning', 'afternoon', 'evening'].every((k) => typeof salutations[k] === 'string')) throw new Error('bot.yml: "salutations" needs morning, afternoon and evening.');
  if (!isWords(greetings) || !isWords(thanks)) throw new Error('bot.yml: "greetings" and "thanks" must be lists of words.');
  if (!isRecord(shortcuts) || !Object.values(shortcuts).every((v) => typeof v === 'string')) throw new Error('bot.yml: "shortcuts" must map what you type to what it means.');
  if (!isRecord(city) || typeof city.name !== 'string' || typeof city.timeZone !== 'string' || !['lat', 'lon', 'elevation'].every((k) => typeof city[k] === 'number')) throw new Error('bot.yml: "default_city" needs name, lat, lon, elevation and timeZone.');
  return data as unknown as BotConfig;
}
