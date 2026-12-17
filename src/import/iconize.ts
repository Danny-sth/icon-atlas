import { iconId } from '../icons/IconLibrary';
import { EMOJI_PACK, isEmoji, parseColorValue } from '../icons/value';
import { emptyImport, isRecord, squash, type Imported, type NameLookup } from './shared';

/** The id of the Iconize plugin, which is also the name of its folder. */
export const ICONIZE_ID = 'obsidian-icon-folder';

/** The key of Iconize's data under which its own settings live; every other key is a vault path. */
const SETTINGS_KEY = 'settings';

/**
 * Iconize writes an icon as a pack prefix and the icon's name in capitalized words: `LiArrowUp`.
 * These are its packs that have a counterpart here; Feather's drawings live on in Lucide.
 */
const PACK_OF_PREFIX: Readonly<Record<string, string>> = { Li: 'lucide', Ti: 'tabler', Fi: 'lucide' };

function convertIcon(name: string, lookup: NameLookup): string | null {
  if (isEmoji(name)) return iconId(EMOJI_PACK, name);
  const pack = PACK_OF_PREFIX[name.slice(0, 2)];
  if (pack === undefined) return null;
  const found = lookup(pack, squash(name.slice(2)));
  return found === null ? null : iconId(pack, found);
}

/** Reads the icons of files and folders out of Iconize's data.json. */
export function convertIconize(data: unknown, lookup: NameLookup): Imported {
  const result = emptyImport();
  if (!isRecord(data)) return result;

  for (const [path, entry] of Object.entries(data)) {
    if (path === SETTINGS_KEY) continue;
    const name = isRecord(entry) ? entry.iconName : entry;
    // A folder that only passes an icon on to its files is stored without an icon of its own.
    if (typeof name !== 'string' || name === '') continue;

    const icon = convertIcon(name, lookup);
    if (icon === null) {
      result.skipped++;
      continue;
    }
    const color = isRecord(entry) ? parseColorValue(entry.iconColor) : undefined;
    result.icons[path] = color === undefined ? { icon } : { icon, color };
  }
  return result;
}
