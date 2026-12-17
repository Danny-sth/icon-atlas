import type { IconChoice } from './types';

/** A tag as it is stored: without `#`. Case is kept, as the app shows a tag the way it was first written. */
export function tagKey(tag: string): string {
  return tag.trim().replace(/^#/, '');
}

/** The icon of a tag: its own, else the one of the nearest tag it is nested under. */
export function tagChoice(tags: Readonly<Record<string, IconChoice>>, tag: string): IconChoice | null {
  const wanted = tagKey(tag).toLowerCase();
  if (wanted === '') return null;
  let best: { length: number; choice: IconChoice } | null = null;
  for (const [key, choice] of Object.entries(tags)) {
    const own = key.toLowerCase();
    if ((wanted === own || wanted.startsWith(own + '/')) && (!best || own.length > best.length)) {
      best = { length: own.length, choice };
    }
  }
  return best?.choice ?? null;
}
