import { iconId } from '../icons/IconLibrary';
import type { IconRule, RuleTarget } from '../icons/rules';
import type { IconChoice } from '../icons/types';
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

/** A prefix is one capital and the small letters after it; the icon's name starts at the next capital or digit. */
const PREFIXED_NAME = /^([A-Z][a-z]*)(.+)$/;
const TARGET_OF: Readonly<Record<string, RuleTarget>> = { everything: 'all', files: 'files', folders: 'folders' };

function convertIcon(name: string, lookup: NameLookup): string | null {
  if (isEmoji(name)) return iconId(EMOJI_PACK, name);
  const parts = PREFIXED_NAME.exec(name);
  const pack = parts ? PACK_OF_PREFIX[parts[1]] : undefined;
  if (!parts || pack === undefined) return null;
  const found = lookup(pack, squash(parts[2]));
  return found === null ? null : iconId(pack, found);
}

function choiceOf(name: string, color: unknown, lookup: NameLookup): IconChoice | null {
  const icon = convertIcon(name, lookup);
  if (icon === null) return null;
  const tint = parseColorValue(color);
  return tint === undefined ? { icon } : { icon, color: tint };
}

function compiles(expression: string): boolean {
  try {
    new RegExp(expression);
    return true;
  } catch {
    return false;
  }
}

/**
 * Iconize tries its rule as a regular expression on the name and, when it does not compile, as a piece of the name.
 * A rule on the whole path has no counterpart here.
 */
function convertRule(entry: unknown, lookup: NameLookup): IconRule | null {
  if (!isRecord(entry) || typeof entry.rule !== 'string' || entry.rule === '' || typeof entry.icon !== 'string') return null;
  if (entry.useFilePath === true) return null;
  const choice = choiceOf(entry.icon, entry.color, lookup);
  if (choice === null) return null;
  const target = TARGET_OF[typeof entry.for === 'string' ? entry.for : 'everything'] ?? 'all';
  const pattern = compiles(entry.rule) ? `/${entry.rule}/` : `*${entry.rule}*`;
  return { kind: 'name', pattern, target, choice };
}

function orderOf(entry: unknown): number {
  return isRecord(entry) && typeof entry.order === 'number' ? entry.order : 0;
}

/** Reads the icons of files and folders, and the rules, out of Iconize's data.json. */
export function convertIconize(data: unknown, lookup: NameLookup): Imported {
  const result = emptyImport();
  if (!isRecord(data)) return result;

  for (const [path, entry] of Object.entries(data)) {
    if (path === SETTINGS_KEY) continue;
    const name = isRecord(entry) ? entry.iconName : entry;
    // A folder that only passes an icon on to its files is stored without an icon of its own.
    if (typeof name !== 'string' || name === '') continue;

    const choice = choiceOf(name, isRecord(entry) ? entry.iconColor : undefined, lookup);
    if (choice === null) result.skipped++;
    else result.icons[path] = choice;
  }

  const settings = data[SETTINGS_KEY];
  const rules = isRecord(settings) && Array.isArray(settings.rules) ? (settings.rules as unknown[]) : [];
  // The sort is stable: of two rules with the same order, the one added first stays first, as in Iconize.
  for (const entry of [...rules].sort((a, b) => orderOf(a) - orderOf(b))) {
    const rule = convertRule(entry, lookup);
    if (rule === null) result.skipped++;
    else result.rules.push(rule);
  }
  return result;
}
