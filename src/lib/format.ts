/** Display helpers. */
import type { Place, Span } from './engine';

export const clock = (t: Date, place: Place): string => new Intl.DateTimeFormat('en-US', { timeZone: place.timeZone, hour: 'numeric', minute: '2-digit' }).format(t);
export const spanText = (s: Span, place: Place): string => `${clock(s.start, place)} – ${clock(s.end, place)}`;

/** Save text as a file from the browser. */
export function download(filename: string, text: string, type: string): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
