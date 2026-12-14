/** Offline city search over the bundled GeoNames list. */
import type { Place } from './engine';
import { matchPlaces, type CityFile } from './engine/cities';

let loading: Promise<CityFile> | undefined;

/** The bundled city list, fetched once. */
export function loadCities(): Promise<CityFile> {
  return (loading ??= fetch(`${import.meta.env.BASE_URL}data/cities.json`).then((r) => {
    if (!r.ok) throw new Error('City list did not load');
    return r.json() as Promise<CityFile>;
  }).catch((error: unknown) => { loading = undefined; throw error; }));
}

/** Cities whose name starts with the query ("Salem, Tamil" narrows by region), largest first. */
export async function searchPlaces(query: string, limit = 8): Promise<Place[]> {
  if ((query.split(',')[0] ?? '').trim().length < 2) return [];
  return matchPlaces(await loadCities(), query, limit);
}
