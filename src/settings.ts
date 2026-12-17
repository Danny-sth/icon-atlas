import type { IconRule } from './icons/rules';
import type { IconChoice } from './icons/types';

/** Everything the plugin keeps in data.json. */
export interface IconAtlasData {
  /** Folders get an icon by their name. */
  autoFolders: boolean;
  /** Files other than notes get an icon by their name or extension. */
  autoFiles: boolean;
  /** Tabs show the icon of the file they hold. */
  showInTabs: boolean;
  /** Links to a file show its icon. */
  showInLinks: boolean;
  /** A note shows its icon above its title. */
  showInTitle: boolean;
  /** Files take the icon picked for the nearest folder above them. */
  inherit: boolean;
  /** The property a note's icon is read from; its color is read from `<name>-color`. Empty: notes are not read. */
  property: string;
  /** An icon picked for a note is written to its properties instead of data.json. */
  saveToProperty: boolean;
  /** The vault folder whose images are offered as icons. Empty: none. */
  customFolder: string;
  /** Packs hidden from the picker. Icons already picked from them are still drawn. */
  disabledPacks: string[];
  /** Picked icons by vault path. */
  icons: Record<string, IconChoice>;
  /** Picked icons by tag, without `#`. */
  tags: Record<string, IconChoice>;
  /** Picked icons by property name. */
  properties: Record<string, IconChoice>;
  /** Tried in order; the first rule that matches gives the icon. */
  rules: IconRule[];
  /** The most recently picked icons, newest first. */
  recent: string[];
}

export const RECENT_LIMIT = 24;

export const DEFAULT_DATA: IconAtlasData = {
  autoFolders: true,
  autoFiles: true,
  showInTabs: true,
  showInLinks: true,
  showInTitle: true,
  inherit: false,
  property: 'icon',
  saveToProperty: false,
  customFolder: '',
  disabledPacks: [],
  icons: {},
  tags: {},
  properties: {},
  rules: [],
  recent: [],
};

/** Fills what a stored data.json lacks with defaults. */
export function withDefaults(stored: Partial<IconAtlasData> | null): IconAtlasData {
  return {
    ...DEFAULT_DATA,
    ...stored,
    disabledPacks: [...(stored?.disabledPacks ?? [])],
    icons: { ...stored?.icons },
    tags: { ...stored?.tags },
    properties: { ...stored?.properties },
    rules: (stored?.rules ?? []).map((rule) => ({ ...rule })),
    recent: [...(stored?.recent ?? [])],
  };
}

/** Puts `icon` at the head of the recent list, without duplicates, within the limit. */
export function rememberRecent(recent: readonly string[], icon: string): string[] {
  return [icon, ...recent.filter((other) => other !== icon)].slice(0, RECENT_LIMIT);
}

/** Adds the entries of `from` that `into` does not have yet. Returns how many were added. */
export function addMissing<T>(into: Record<string, T>, from: Readonly<Record<string, T>>): number {
  let added = 0;
  for (const [key, value] of Object.entries(from)) {
    if (Object.prototype.hasOwnProperty.call(into, key)) continue;
    into[key] = value;
    added++;
  }
  return added;
}
