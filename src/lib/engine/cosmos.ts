/** Where a date falls in the yugas, manvantaras and kalpa. */
import { load } from 'js-yaml';
import type { Place } from './astro';
import cosmosText from './cosmos.yml?raw';
import { yugaFor } from './yuga';

export interface Cosmos {
  manus: string[];
  current: { manvantara: number; mahayuga: number; brahmaYear: number };
  yugas: { name: string; years: number; text: string }[];
  scales: { name: string; years: number; text: string; source: string }[];
  vedanta: { title: string; text: string; source: string }[];
  differences: string;
  daily: { unit: string; length: string }[];
}
export const COSMOS = load(cosmosText) as Cosmos;

/** Years completed in the present cycles. */
export interface CosmicPosition { manu: string; kaliElapsed: number; mahayugaElapsed: number; manvantaraElapsed: number; kalpaElapsed: number; sankalpa: string }

/**
 * Locate a date in the present kalpa by the sankalpa (Puranic) count.
 * @param date ISO date.
 * @param place Used to fix when the year turns.
 */
export function cosmicPosition(date: string, place: Place): CosmicPosition {
  const { kaliYear, samvatsara } = yugaFor(date, place);
  const [krita, treta, dvapara] = COSMOS.yugas.map((y) => y.years) as [number, number, number];
  const mahayuga = krita + treta + dvapara + (COSMOS.yugas[3]?.years ?? 0);
  const { manvantara, mahayuga: nth } = COSMOS.current;
  const mahayugaElapsed = krita + treta + dvapara + kaliYear;
  const manvantaraElapsed = (nth - 1) * mahayuga + mahayugaElapsed;
  // Completed manvantaras, each with the twilight before it and one before the present one.
  const kalpaElapsed = (manvantara - 1) * 71 * mahayuga + manvantara * krita + manvantaraElapsed;
  const manu = COSMOS.manus[manvantara - 1] as string;
  return {
    manu, kaliElapsed: kaliYear, mahayugaElapsed, manvantaraElapsed, kalpaElapsed,
    sankalpa: `Dvitiya parardhe, Shvetavaraha kalpe, ${manu} manvantare, ashtavimshatitame kaliyuge, prathame pade, ${samvatsara} nama samvatsare`,
  };
}
