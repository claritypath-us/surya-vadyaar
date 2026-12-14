/** The nine grahas with their hastas (hand gestures), from navagraha.yml. */
import { load } from 'js-yaml';
import navagrahaText from './navagraha.yml?raw';

export interface Hasta {
  id: string; name: string; sanskrit_title: string; alias: string; alternative_names: string[];
  /** Image file name of the graha. */
  icon: string;
  shlokam: string;
  gestures: { left_hand: string; right_hand: string; position?: string };
  instructions: string;
}

const data = load(navagrahaText) as { description: string; navagraha_hastas: Hasta[] };
export const NAVAGRAHA_ABOUT: string = data.description;

/** Chart codes for the ids used in the YAML. */
const CODES: Record<string, string> = { surya: 'Su', chandra: 'Mo', kuja: 'Ma', budha: 'Me', guru: 'Ju', shukra: 'Ve', shani: 'Sa', rahu: 'Ra', ketu: 'Ke' };

/** Graha details keyed by chart code. */
export const NAVAGRAHA: Readonly<Record<string, Hasta>> = Object.fromEntries(data.navagraha_hastas.map((g) => [CODES[g.id], g]));
