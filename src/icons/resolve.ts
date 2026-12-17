import { firstMatch, type IconRule, type RuleSubject } from './rules';
import type { IconChoice } from './types';

/** Where the icon of a file or a folder can come from. */
export interface IconSources {
  /** The icon written in a note's own properties. */
  ofNote(path: string): IconChoice | null;
  /** The icon picked for exactly this path. */
  picked(path: string): IconChoice | undefined;
  rules: readonly IconRule[];
  /** A file or a folder as the rules see it. */
  subject(path: string, isFolder: boolean): RuleSubject;
  /** Files take the icon picked for the nearest folder above them. */
  inherit: boolean;
  /** The icon that fits a name or a file type. */
  automatic(path: string, isFolder: boolean): string | null;
}

/**
 * The icon shown for a path. The more specific source wins: what the note itself says,
 * then what was picked for the path, then the first rule that matches, then the icon of
 * a folder above, then the automatic one.
 */
export function resolveIcon(sources: IconSources, path: string, isFolder: boolean): IconChoice | null {
  if (!isFolder) {
    const own = sources.ofNote(path);
    if (own) return own;
  }
  const picked = sources.picked(path);
  if (picked) return picked;

  if (sources.rules.length > 0) {
    const byRule = firstMatch(sources.rules, sources.subject(path, isFolder));
    if (byRule) return byRule;
  }
  if (sources.inherit && !isFolder) {
    const inherited = pickedAbove(sources, path);
    if (inherited) return inherited;
  }
  const automatic = sources.automatic(path, isFolder);
  return automatic === null ? null : { icon: automatic };
}

function pickedAbove(sources: IconSources, path: string): IconChoice | undefined {
  for (let slash = path.lastIndexOf('/'); slash !== -1; slash = path.lastIndexOf('/', slash - 1)) {
    const picked = sources.picked(path.slice(0, slash));
    if (picked) return picked;
  }
  return undefined;
}
