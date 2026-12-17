import { THEME_COLORS } from './color';
import { CUSTOM_PACK } from './custom';
import { iconId, splitIconId } from './IconLibrary';
import type { IconChoice } from './types';

/** The pack of icons that are a single emoji, drawn as text. */
export const EMOJI_PACK = 'emoji';
/** The prefix the app gives to its built-in icons, as other plugins and themes write them. */
const APP_ICON_PREFIX = 'lucide-';
const HEX = /^#[0-9a-f]{6}$/i;
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
/** A digit, `#` or `*` in a key cap: an emoji made of an ordinary character. */
const KEYCAP = /[#*0-9]\uFE0F?\u20E3/gu;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/** True for text that is one emoji, or a short run of them, and nothing else. */
export function isEmoji(text: string): boolean {
  if (text.length > 16) return false;
  const withoutKeycaps = text.replace(KEYCAP, '');
  if (LETTER_OR_DIGIT.test(withoutKeycaps)) return false;
  return withoutKeycaps !== text || EMOJI.test(text);
}

/** Separates the pack from the name in a note's property. A colon there would make the app show the value as a web link. */
const PROPERTY_SEPARATOR = '/';

/**
 * Reads an icon written by hand: in a note's property, or in another plugin's data.
 * Accepts `pack/name`, `pack:name`, the app's own `lucide-name`, and an emoji.
 */
export function parseIconValue(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (text === '') return null;
  if (isEmoji(text)) return iconId(EMOJI_PACK, text);
  const parts = splitIconId(text);
  if (parts) return named(parts.pack, parts.name);
  const slash = text.indexOf(PROPERTY_SEPARATOR);
  if (slash > 0 && slash < text.length - 1) return named(text.slice(0, slash), text.slice(slash + 1));
  if (text.toLowerCase().startsWith(APP_ICON_PREFIX) && text.length > APP_ICON_PREFIX.length) {
    return named('lucide', text.slice(APP_ICON_PREFIX.length));
  }
  return null;
}

/** Names of packs and of their icons are lower case; only a file of the user's own keeps the case of its name. */
function named(pack: string, name: string): string {
  const ownPack = pack.toLowerCase();
  return iconId(ownPack, ownPack === CUSTOM_PACK ? name : name.toLowerCase());
}

/** Reads a color written by hand: a theme color name or a six-digit hex value. */
export function parseColorValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.trim().toLowerCase();
  if ((THEME_COLORS as readonly string[]).includes(text) || HEX.test(text)) return text;
  return undefined;
}

/** The choice a pair of hand-written values stands for, or null when the icon is not readable. */
export function parseChoice(icon: unknown, color: unknown): IconChoice | null {
  const id = parseIconValue(icon);
  if (id === null) return null;
  const parsedColor = parseColorValue(color);
  return parsedColor === undefined ? { icon: id } : { icon: id, color: parsedColor };
}

/** How an icon is written into a note's property: an emoji as itself, any other icon as `pack/name`. */
export function formatIconValue(id: string): string {
  const parts = splitIconId(id);
  if (!parts) return id;
  return parts.pack === EMOJI_PACK ? parts.name : parts.pack + PROPERTY_SEPARATOR + parts.name;
}
