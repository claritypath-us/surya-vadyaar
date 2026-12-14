/** How calendar events are grouped, coloured and abbreviated on screen and paper. */
import type { CalendarEvent, EventKind } from '../engine';

export type Group = 'festival' | 'holiday' | 'moon' | 'ekadasi' | 'pradosham' | 'family';

export const GROUPS: [Group, string][] = [['festival', 'Festivals'], ['holiday', 'Holidays'], ['family', 'Family days'], ['moon', 'Amavasai & Pournami'], ['ekadasi', 'Ekadasi'], ['pradosham', 'Pradosham']];

const GROUP_OF: Record<EventKind, Group> = {
  festival: 'festival', holiday: 'holiday', amavasya: 'moon', purnima: 'moon', ekadasi: 'ekadasi', pradosham: 'pradosham',
  janma: 'family', shraddha: 'family', birthday: 'family', anniversary: 'family',
};
export const groupOf = (event: CalendarEvent): Group => GROUP_OF[event.kind];

const FAMILY_LABEL: Partial<Record<EventKind, string>> = { birthday: 'Birthday', janma: 'Star day', shraddha: 'Thithi', anniversary: 'Anniversary' };

/** The person or couple of a family event, without the repeated suffix. */
export const who = (event: CalendarEvent): string => event.name.replace(/: [^:]*$/, '');

/** A label short enough for a day box, such as "Star day: Meena". */
export function shortLabel(event: CalendarEvent): string {
  const family = FAMILY_LABEL[event.kind];
  return family ? `${family}: ${who(event)}` : event.name.replace(/ \(.*\)$/, '');
}

/** Events keyed by date, each day in order of importance. */
export function byDate(events: CalendarEvent[]): Map<string, CalendarEvent[]> {
  const order: Group[] = ['festival', 'family', 'holiday', 'moon', 'ekadasi', 'pradosham'];
  const map = new Map<string, CalendarEvent[]>();
  for (const event of events) map.set(event.date, [...(map.get(event.date) ?? []), event]);
  for (const list of map.values()) list.sort((a, b) => order.indexOf(groupOf(a)) - order.indexOf(groupOf(b)));
  return map;
}

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
