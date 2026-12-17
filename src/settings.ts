import type { IconChoice } from './icons/types';

/** Everything the plugin keeps in data.json. */
export interface IconAtlasData {
  /** Folders get an icon by their name. */
  autoFolders: boolean;
  /** Files other than notes get an icon by their name or extension. */
  autoFiles: boolean;
  /** Tabs show the icon of the file they hold. */
  showInTabs: boolean;
  /** Packs hidden from the picker. Icons already picked from them are still drawn. */
  disabledPacks: string[];
  /** Picked icons by vault path. */
  icons: Record<string, IconChoice>;
  /** The most recently picked icons, newest first. */
  recent: string[];
}

export const RECENT_LIMIT = 24;

export const DEFAULT_DATA: IconAtlasData = {
  autoFolders: true,
  autoFiles: true,
  showInTabs: true,
  disabledPacks: [],
  icons: {},
  recent: [],
};

/** Fills what a stored data.json lacks with defaults. */
export function withDefaults(stored: Partial<IconAtlasData> | null): IconAtlasData {
  return {
    ...DEFAULT_DATA,
    ...stored,
    disabledPacks: [...(stored?.disabledPacks ?? [])],
    icons: { ...stored?.icons },
    recent: [...(stored?.recent ?? [])],
  };
}

/** Puts `icon` at the head of the recent list, without duplicates, within the limit. */
export function rememberRecent(recent: readonly string[], icon: string): string[] {
  return [icon, ...recent.filter((other) => other !== icon)].slice(0, RECENT_LIMIT);
}
