/**
 * Prompt templates for a language model. Pure text building, so the web app and
 * a chat bot send the same thing. Chart text carries positions only, never who
 * or where someone was born.
 */
import { load } from 'js-yaml';
import { askResult, longDate, type AskContext } from './ask';
import { yearEvents } from './calendar';
import { cosmicPosition } from './cosmos';
import type { Jatakam } from './jatakam';
import { RASHIS } from './names';
import { dayPanchang, type Span } from './panchang';
import promptsText from './prompts.yml?raw';

export interface Message { role: 'system' | 'user'; content: string }
export type TemplateKind = 'jatakam' | 'ask';
export interface Template { id: string; name: string; for: TemplateKind; system: string; prompt: string }

const BUILT_IN = load(promptsText) as { rules: string; templates: Template[] };
export const TEMPLATES: readonly Template[] = BUILT_IN.templates;

/**
 * Read user-written templates: a YAML list, or a map with a `templates` list.
 * @throws Error naming the first entry that is incomplete.
 */
export function parseTemplates(text: string): Template[] {
  if (!text.trim()) return [];
  const data = load(text) as unknown;
  const list = Array.isArray(data) ? data : (data as { templates?: unknown } | null)?.templates;
  if (!Array.isArray(list)) throw new Error('Write a list of templates, each starting with "- id:".');
  return list.map((entry, index) => {
    const t = entry as Partial<Template> | null;
    if (!t || !['id', 'name', 'system', 'prompt'].every((key) => typeof t[key as keyof Template] === 'string')) throw new Error(`Template ${index + 1} needs id, name, system and prompt.`);
    if (t.for !== 'jatakam' && t.for !== 'ask') throw new Error(`Template ${index + 1}: "for" must be jatakam or ask.`);
    return { id: t.id!, name: t.name!, for: t.for, system: t.system!, prompt: t.prompt! };
  });
}

/** Built-in and user templates of one kind; a user template replaces a built-in one with the same id. */
export function templatesFor(kind: TemplateKind, custom: readonly Template[] = []): Template[] {
  const byId = new Map([...TEMPLATES, ...custom].map((t) => [t.id, t]));
  return [...byId.values()].filter((t) => t.for === kind);
}

/**
 * The chart as text.
 * @param chart Computed birth chart.
 * @param options Gender for wording, and whether the birth time (hence lagna) is known.
 */
export function chartFacts(chart: Jatakam, options: { gender: string; timeKnown: boolean }): string {
  const house = (rashi: number): string => (options.timeKnown ? `, house ${((rashi - chart.lagna.rashi + 12) % 12) + 1}` : '');
  return [
    options.gender ? `Gender: ${options.gender}` : 'Gender: not stated; use neutral wording.',
    options.timeKnown ? `Lagna: ${RASHIS[chart.lagna.rashi]}` : 'Birth time unknown: do not discuss lagna or houses.',
    `Janma rashi: ${chart.rashi}`,
    `Janma nakshatra: ${chart.nakshatra}, pada ${chart.pada}`,
    `Tithi: ${chart.tithi}. Vara: ${chart.vara}.`,
    'Grahas:',
    ...chart.grahas.map((g) => `- ${g.name}: ${RASHIS[g.rashi]}${house(g.rashi)}, ${g.nakshatra} pada ${g.pada}${g.retrograde && g.code !== 'Ra' && g.code !== 'Ke' ? ', retrograde' : ''}`),
  ].join('\n');
}

const time = (t: Date, timeZone: string): string => new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(t);

/** What the engine knows that bears on a question: today, what is coming, and the computed answer. */
export function askFacts(question: string, context: AskContext): string {
  const { place, today } = context;
  const answer = askResult(question, context);
  const day = dayPanchang(today, place);
  const span = (s: Span): string => `${time(s.start, place.timeZone)} to ${time(s.end, place.timeZone)}`;
  const year = Number(today.slice(0, 4));
  const coming = [year, year + 1]
    .flatMap((y) => yearEvents(y, place))
    .filter((e) => e.date >= today && (e.kind === 'festival' || e.kind === 'amavasya'))
    .slice(0, 12);
  const cosmos = cosmicPosition(today, place);
  return [
    `Today: ${longDate(today)}, at ${place.name}.`,
    `Today's panchangam: ${day.tamil.monthName} ${day.tamil.day}; tithi ${day.tithi.name}; nakshatra ${day.nakshatra.name}.`,
    `Today's times: Rahu kalam ${span(day.periods.rahu)}; Yamagandam ${span(day.periods.yamagandam)}; Gulika ${span(day.periods.gulika)}.`,
    `Sankalpa: ${cosmos.sankalpa}. Kali year ${cosmos.kaliElapsed}.`,
    'Coming observances:',
    ...coming.map((e) => `- ${longDate(e.date)}: ${e.name}`),
    ...(answer.matched ? [`Computed answer to the question: ${answer.text}`] : []),
  ].join('\n');
}

/**
 * Fill a template. Data the template leaves out is appended, so editing a
 * template never silently drops the chart or the question.
 */
export function buildMessages(template: Template, values: { chart?: string; question?: string; facts?: string }): [Message, Message] {
  let prompt = template.prompt.trim();
  const missing: string[] = [];
  for (const [key, value] of Object.entries(values)) {
    if (!value) continue;
    if (prompt.includes(`{${key}}`)) prompt = prompt.split(`{${key}}`).join(value);
    else missing.push(value);
  }
  return [
    { role: 'system', content: `${template.system.trim()}\n${BUILT_IN.rules.trim()}` },
    { role: 'user', content: [prompt.replace(/\{chart\}/g, '').trim(), ...missing].join('\n\n') },
  ];
}
