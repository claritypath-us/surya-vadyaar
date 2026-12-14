/** Short explanations of panchangam and jatakam terms. */
import { load } from 'js-yaml';
import glossaryText from './glossary.yml?raw';

export interface Term { title: string; text: string }
export const GLOSSARY = load(glossaryText) as Record<string, Term>;
