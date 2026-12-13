/** Offline city search over the bundled GeoNames list. */
import type { Place } from './engine';

interface CityFile { zones: string[]; cities: [string, string, string, number, number, number][] }

let loading: Promise<CityFile> | undefined;

const plain = (text: string): string => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Cities whose name starts with the query ("Salem, Tamil" narrows by region), largest first. */
export async function searchPlaces(query: string, limit = 8): Promise<Place[]> {
  const [name = '', ...rest] = plain(query).split(',').map((part) => part.trim());
  if (name.length < 2) return [];
  loading ??= fetch(`${import.meta.env.BASE_URL}data/cities.json`).then((r) => {
    if (!r.ok) throw new Error('City list did not load');
    return r.json() as Promise<CityFile>;
  }).catch((error: unknown) => { loading = undefined; throw error; });
  const { zones, cities } = await loading;
  const within = rest.join(' ');
  const found: Place[] = [];
  for (const [city, region, country, lat, lon, zone] of cities) {
    if (!plain(city).startsWith(name) || !plain(`${region} ${country}`).includes(within)) continue;
    found.push({ name: [city, region, country].filter(Boolean).join(', '), lat, lon, elevation: 0, timeZone: zones[zone] as string });
    if (found.length === limit) break;
  }
  return found;
}
