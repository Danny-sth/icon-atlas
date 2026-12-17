import type { IconChoice } from '../icons/types';
import { parseChoice } from '../icons/value';
import { emptyImport, isRecord, type Imported } from './shared';

export const ICONIC_ID = 'iconic';

/** Iconic keeps one table per kind of item; each maps an id to `{ icon, color }`. */
function convertTable(table: unknown, into: Record<string, IconChoice>, result: Imported): void {
  if (!isRecord(table)) return;
  for (const [key, entry] of Object.entries(table)) {
    // An entry may hold a color alone: a tint for the item's default icon, which has no counterpart here.
    if (!isRecord(entry) || entry.icon === undefined) continue;
    const choice = parseChoice(entry.icon, entry.color);
    if (choice === null) result.skipped++;
    else into[key] = choice;
  }
}

/** Reads the icons of files, folders, tags and properties out of Iconic's data.json. */
export function convertIconic(data: unknown): Imported {
  const result = emptyImport();
  if (!isRecord(data)) return result;
  convertTable(data.fileIcons, result.icons, result);
  convertTable(data.tagIcons, result.tags, result);
  convertTable(data.propertyIcons, result.properties, result);
  return result;
}
