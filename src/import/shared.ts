import type { IconRule } from '../icons/rules';
import type { IconChoice } from '../icons/types';

/** Finds an icon of a pack by its name with case and separators removed, as other plugins spell names their own way. */
export type NameLookup = (pack: string, squashedName: string) => string | null;

/** A name reduced to its letters and digits, lower case: `ArrowUpRight` and `arrow-up-right` become the same. */
export function squash(name: string): string {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

/** Builds a lookup over the names of the given packs. */
export function nameLookup(namesOf: (pack: string) => readonly string[]): NameLookup {
  const indexes = new Map<string, Map<string, string>>();
  return (pack, squashedName) => {
    let index = indexes.get(pack);
    if (!index) {
      index = new Map();
      for (const name of namesOf(pack)) {
        // The first spelling wins: "arrow-up" before a later alias that squashes the same.
        if (!index.has(squash(name))) index.set(squash(name), name);
      }
      indexes.set(pack, index);
    }
    return index.get(squashedName) ?? null;
  };
}

/** What an import found. */
export interface Imported {
  /** Icons of files and folders, by vault path. */
  icons: Record<string, IconChoice>;
  tags: Record<string, IconChoice>;
  properties: Record<string, IconChoice>;
  rules: IconRule[];
  /** Entries whose icon has no counterpart here. */
  skipped: number;
}

export function emptyImport(): Imported {
  return { icons: {}, tags: {}, properties: {}, rules: [], skipped: 0 };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
