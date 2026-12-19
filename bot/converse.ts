/** What the bot says back to one message. Pure: no network, storage or clock of its own. */
import { askResult, localDate, type Place } from '../src/lib/engine';
import { wallTime } from '../src/lib/engine/time';
import type { BotConfig } from './config';

/** What is remembered about one person. */
export interface UserState { name?: string; place?: Place }

/** One message to send; `imageUrl` makes `text` its caption. */
export interface Reply { text: string; imageUrl?: string }

/** A reply and the state to keep afterwards; `null` means erase it. */
export interface Turn { reply: Reply; state: UserState | null }

/** Find cities by name, largest first. */
export type FindPlaces = (query: string) => Promise<Place[]>;

const MAX_NAME = 40;

/** Replace a whole-message shortcut, or a leading one followed by more words. */
export function expandShortcut(text: string, shortcuts: Readonly<Record<string, string>>): string {
  const lookup = new Map(Object.entries(shortcuts).map(([k, v]) => [k.toLowerCase(), v]));
  const whole = lookup.get(text.toLowerCase());
  if (whole !== undefined) return whole;
  const [first = '', ...rest] = text.split(' ');
  const head = lookup.get(first.toLowerCase());
  return head === undefined ? text : [head, ...rest].join(' ');
}

/**
 * Answer one message.
 * @param message What the person typed.
 * @param state What is remembered about them.
 * @param config Wording from `bot.yml`.
 * @param now The current instant.
 * @param findPlaces City search for the `city` command.
 * @returns The reply and the state to keep.
 */
export async function converse(message: string, state: UserState, config: BotConfig, now: Date, findPlaces: FindPlaces): Promise<Turn> {
  const typed = message.replace(/\s+/g, ' ').trim();
  const bare = typed.replace(/[\s!.?]+$/, '') || typed;
  const text = expandShortcut(bare, config.shortcuts);
  const lower = text.toLowerCase();

  const fill = (template: string, who: UserState = state): string => {
    const place = who.place ?? config.default_city;
    const { hour } = wallTime(now, place.timeZone);
    const salutation = config.salutations[hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'];
    const values: Record<string, string> = { salutation, name: who.name ?? config.address, city: place.name, app_url: config.app_url };
    return template
      .replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all)
      // Tidy the gap an empty name leaves.
      .replace(/ +([.,!])/g, '$1')
      .replace(/ {2,}/g, ' ')
      .trim();
  };
  const say = (template: string, next: UserState | null = state): Turn => ({ reply: { text: fill(template, next ?? {}) }, state: next });

  if (config.greetings.some((g) => g.toLowerCase() === lower)) return { reply: { text: fill(config.welcome), imageUrl: config.logo_url }, state };
  if (config.thanks.some((t) => t.toLowerCase() === lower)) return say(config.thanks_reply);
  if (lower === 'menu' || lower === 'help') return say(config.menu);
  if (lower === 'forget') return say(config.forgotten, null);

  const command = /^(city|name) (.+)$/i.exec(text);
  if (command?.[1]?.toLowerCase() === 'name') {
    const name = (command[2] as string).replace(/[*_~`{}]/g, '').trim().slice(0, MAX_NAME);
    if (name) return say(config.name_set, { ...state, name });
  }
  if (command?.[1]?.toLowerCase() === 'city') {
    const [place] = await findPlaces(command[2] as string);
    return place ? say(config.city_set, { ...state, place }) : say(config.city_unknown);
  }

  if (/jat[ah]?k|jathak|horoscope|vedic roots|gotra/.test(lower)) return say(config.jatakam);

  const place = state.place ?? config.default_city;
  const answer = askResult(text, { place, today: localDate(now, place.timeZone) });
  if (!answer.matched) return say(config.unknown);
  // The engine's pointer to a tab of the web app means nothing in a chat.
  const body = answer.text.replace(' The Cosmos tab explains each scale.', '');
  const extras = [fill(config.sign_off), state.place ? '' : fill(config.city_hint)].filter(Boolean);
  return { reply: { text: [body, ...extras].join('\n\n') }, state };
}
