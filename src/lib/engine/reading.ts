/** Prompt for a narrative jatakam reading. Carries chart positions only, never who or where. */
import type { Jatakam } from './jatakam';
import { RASHIS } from './names';

export interface Message { role: 'system' | 'user'; content: string }

const SYSTEM = `You are a warm, traditional South Indian jothishi writing for a modern family.
Write a detailed reading of the birth chart supplied, in plain English, about 700 to 900 words, in Markdown.
Use these headings: Overview; Temperament and character; Strengths; Areas for care; Learning and work; Family and relationships; Spiritual leanings.
Ground every statement in a placement from the chart and name it (graha, rashi, house or nakshatra).
Use only the placements given. Do not invent dashas, transits, yogas you cannot verify, dates or events.
Present tendencies, not certainties. Never predict death, illness or misfortune, and give no medical, legal or financial advice.
Do not recommend paid remedies or gemstones.`;

/**
 * Build the messages sent to a language model.
 * @param chart Computed birth chart.
 * @param options Gender for wording, and whether the birth time (hence lagna) is known.
 */
export function readingMessages(chart: Jatakam, options: { gender: string; timeKnown: boolean }): Message[] {
  const house = (rashi: number): string => (options.timeKnown ? `, house ${((rashi - chart.lagna.rashi + 12) % 12) + 1}` : '');
  const lines = [
    options.gender ? `Gender: ${options.gender}` : 'Gender: not stated; use neutral wording.',
    options.timeKnown ? `Lagna: ${RASHIS[chart.lagna.rashi]}` : 'Birth time unknown: do not discuss lagna or houses.',
    `Janma rashi: ${chart.rashi}`,
    `Janma nakshatra: ${chart.nakshatra}, pada ${chart.pada}`,
    `Tithi: ${chart.tithi}. Vara: ${chart.vara}.`,
    'Grahas:',
    ...chart.grahas.map((g) => `- ${g.name}: ${RASHIS[g.rashi]}${house(g.rashi)}, ${g.nakshatra} pada ${g.pada}${g.retrograde && g.code !== 'Ra' && g.code !== 'Ke' ? ', retrograde' : ''}`),
  ];
  return [{ role: 'system', content: SYSTEM }, { role: 'user', content: lines.join('\n') }];
}
