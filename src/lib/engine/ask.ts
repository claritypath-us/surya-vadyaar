/**
 * "Ask Vadyaar": answers a fixed set of questions from the engine. No model and
 * no server, and DOM-free so a WhatsApp bot can reuse it.
 */
import type { Place } from './astro';
import { COSMOS, cosmicPosition } from './cosmos';
import { yearEvents, type CalendarEvent, type EventKind } from './calendar';
import { dayPanchang, type Span } from './panchang';
import { addDays } from './time';
import { yugaFor } from './yuga';

export interface AskContext { place: Place; today: string }

export const EXAMPLES: readonly string[] = [
  'When is rahu kalam today?', 'When is the next Amavasai?', 'When does Garuda Panchami fall?',
  'What is the tithi tomorrow?', 'What yuga are we in now?', 'When is Deepavali?',
];

const clock = (t: Date, place: Place): string => new Intl.DateTimeFormat('en-US', { timeZone: place.timeZone, hour: 'numeric', minute: '2-digit' }).format(t);
const span = (s: Span, place: Place): string => `${clock(s.start, place)} to ${clock(s.end, place)}`;

/** Spell an ISO date for people. */
export const longDate = (date: string): string => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T00:00:00Z`));

/** The date a question is about. */
function dateIn(question: string, today: string): string {
  if (question.includes('tomorrow')) return addDays(today, 1);
  if (question.includes('yesterday')) return addDays(today, -1);
  return /\d{4}-\d{2}-\d{2}/.exec(question)?.[0] ?? today;
}

const FESTIVALS: [RegExp, string][] = [
  [/garuda|naga ?panch/, 'Garuda'], [/deepavali|diwali|deepawali/, 'Deepavali'], [/(vinayag|vinayak|ganesh).*/, 'Vinayaka'],
  [/janmashtami|gokulashtami|krishna jayanthi/, 'Janmashtami'], [/mahalaya|mahalayam/, 'Mahalaya'], [/pongal|sankranti/, 'Pongal'],
  [/puthandu|new year|varusha pirappu/, 'Puthandu'], [/aadi am/, 'Aadi Amavasai'], [/thai am/, 'Thai Amavasai'],
];
const MONTHLY: [RegExp, EventKind][] = [[/am+a?v[aā]s/, 'amavasya'], [/pournami|purnima|full moon/, 'purnima'], [/ekadas/, 'ekadasi'], [/prad[ho]+sh?a/, 'pradosham']];

/** The next matching event on or after today, looking into next year. */
function upcoming(context: AskContext, matches: (e: CalendarEvent) => boolean): CalendarEvent | undefined {
  const year = Number(context.today.slice(0, 4));
  for (const y of [year, year + 1]) {
    const found = yearEvents(y, context.place).find((e) => e.date >= context.today && matches(e));
    if (found) return found;
  }
  return undefined;
}

/** Answer one question, or say what can be asked. */
export function ask(question: string, context: AskContext): string {
  return askResult(question, context).text;
}

/** Answer one question and say whether it was one the engine understands. */
export function askResult(question: string, context: AskContext): { text: string; matched: boolean } {
  const help = `I can answer about rahu kalam, tithi and nakshatra, Amavasai, Pournami, Ekadasi, Pradosham, festivals and the yuga. Try: "${EXAMPLES[0]}"`;
  const text = computed(question, context);
  return text === null ? { text: help, matched: false } : { text, matched: true };
}

/** The computed answer, or null for a question outside the fixed set. */
function computed(question: string, context: AskContext): string | null {
  const q = question.toLowerCase();
  const { place, today } = context;
  const date = dateIn(q, today);
  if (/manvantar|manu\b|kalpa|brahma|sankalpa/.test(q)) {
    const c = cosmicPosition(date, place);
    const kalpa = COSMOS.scales[2]?.years.toLocaleString('en-US');
    return `We are in the Manvantara of ${c.manu}, the 7th of 14, in the Shvetavaraha Kalpa: year ${c.kalpaElapsed.toLocaleString('en-US')} of ${kalpa}. Sankalpa: ${c.sankalpa}. The Cosmos tab explains each scale.`;
  }
  if (/yuga|samvatsara|which year|tamil year/.test(q)) {
    const y = yugaFor(date, place);
    return `By the traditional Surya Siddhanta reckoning we are in ${y.yuga}, year ${y.kaliYear} of 432,000. The samvatsara is ${y.samvatsara} (Saka ${y.sakaYear}). Some modern schools count the yugas differently.`;
  }
  if (/rahu|yama|gulik|abhijit/.test(q)) {
    const p = dayPanchang(date, place).periods;
    return `${longDate(date)} in ${place.name}: Rahu kalam ${span(p.rahu, place)}, Yamagandam ${span(p.yamagandam, place)}, Gulika kalam ${span(p.gulika, place)}, Abhijit muhurta ${span(p.abhijit, place)}.`;
  }
  const festival = FESTIVALS.find(([pattern]) => pattern.test(q));
  const monthly = MONTHLY.find(([pattern]) => pattern.test(q));
  if (festival || monthly) {
    const event = upcoming(context, festival ? (e) => e.name.includes(festival[1]) : (e) => e.kind === (monthly as [RegExp, EventKind])[1]);
    return event ? `${event.name} is next on ${longDate(event.date)} (${event.detail}), reckoned for ${place.name}.` : 'I could not find that in this year or the next.';
  }
  if (/tithi|thithi|nakshatra|star|panchang|today|tomorrow/.test(q)) {
    const d = dayPanchang(date, place);
    return `${longDate(date)} in ${place.name}: ${d.tamil.monthName} ${d.tamil.day}. Tithi ${d.tithi.name} until ${clock(d.tithi.endsAt, place)}, nakshatra ${d.nakshatra.name} until ${clock(d.nakshatra.endsAt, place)}. Sunrise ${clock(d.sunrise, place)}.`;
  }
  if (/jat[ah]?k|jathak|horoscope|vedic roots|gotra/.test(q)) return 'Open the Jatakam tab, choose or add a person, and I will show the chart and Vedic roots.';
  return null;
}
