import { firstMatch, type IconRule, type RuleSubject } from './rules';
import type { IconChoice } from './types';

/** Where the icon of a file or a folder can come from. */
export interface IconSources {
  /** The icon written in a note's own properties. */
  ofNote(path: string): IconChoice | null;
  /** The icon picked for exactly this path. */
  picked(path: string): IconChoice | undefined;
  /** The icon a note directly inside the folder names for it. */
  ofFolder(path: string): IconChoice | null;
  rules: readonly IconRule[];
  /** A file or a folder as the rules see it. */
  subject(path: string, isFolder: boolean): RuleSubject;
  /** Files take the icon picked for the nearest folder above them. */
  inherit: boolean;
  /** The icon that fits a name or a file type. */
  automatic(path: string, isFolder: boolean): string | null;
  /** Whether an icon can be drawn. One that cannot, such as a misspelled name or a deleted image, is passed over. */
  exists(icon: string): boolean;
}

/**
 * The icon shown for a path. The more specific source wins: what the note itself says,
 * then what was picked for the path, then what a note inside a folder says about the
 * folder, then the first rule that matches, then the icon of
 * a folder above, then the automatic one. A source that names an icon which does not exist
 * is passed over, so a slip of the pen never leaves an item bare.
 */
export function resolveIcon(sources: IconSources, path: string, isFolder: boolean): IconChoice | null {
  const drawable = (choice: IconChoice): boolean => sources.exists(choice.icon);
  if (!isFolder) {
    const own = sources.ofNote(path);
    if (own && drawable(own)) return own;
  }
  const picked = sources.picked(path);
  if (picked && drawable(picked)) return picked;
  if (isFolder) {
    const named = sources.ofFolder(path);
    if (named && drawable(named)) return named;
  }

  if (sources.rules.length > 0) {
    const byRule = firstMatch(sources.rules, sources.subject(path, isFolder), drawable);
    if (byRule) return byRule;
  }
  if (sources.inherit && !isFolder) {
    const inherited = pickedAbove(sources, path, drawable);
    if (inherited) return inherited;
  }
  const automatic = sources.automatic(path, isFolder);
  return automatic === null ? null : { icon: automatic };
}

function pickedAbove(sources: IconSources, path: string, drawable: (choice: IconChoice) => boolean): IconChoice | undefined {
  for (let slash = path.lastIndexOf('/'); slash !== -1; slash = path.lastIndexOf('/', slash - 1)) {
    const folder = path.slice(0, slash);
    const picked = sources.picked(folder);
    if (picked && drawable(picked)) return picked;
    const named = sources.ofFolder(folder);
    if (named && drawable(named)) return named;
  }
  return undefined;
}
