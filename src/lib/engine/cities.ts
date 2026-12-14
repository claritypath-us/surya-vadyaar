/** Name search over the bundled GeoNames list, shared by the web app and the bot. */
import type { Place } from './astro';

/** Shape of `data/cities.json`: rows are name, region, country, latitude, longitude, zone index. */
export interface CityFile { zones: string[]; cities: [string, string, string, number, number, number][] }

const plain = (text: string): string => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Cities whose name starts with the query ("Salem, Tamil" narrows by region), largest first.
 * @param file The city list, already ordered by population.
 * @param query City name, optionally followed by a comma and part of the region or country.
 * @param limit Most results to return.
 */
export function matchPlaces(file: CityFile, query: string, limit = 8): Place[] {
  const [name = '', ...rest] = plain(query).split(',').map((part) => part.trim());
  if (name.length < 2) return [];
  const within = rest.join(' ');
  const found: Place[] = [];
  for (const [city, region, country, lat, lon, zone] of file.cities) {
    if (!plain(city).startsWith(name) || !plain(`${region} ${country}`).includes(within)) continue;
    found.push({ name: [city, region, country].filter(Boolean).join(', '), lat, lon, elevation: 0, timeZone: file.zones[zone] as string });
    if (found.length === limit) break;
  }
  return found;
}
