import { searchIcons, type SearchEntry } from './icons/search';
import { iconId } from './icons/IconLibrary';
import type { IconChoice } from './icons/types';
import { formatIconValue, parseColorValue, parseIconValue } from './icons/value';

const SEARCH_LIMIT = 50;

/** What the commands need from the plugin. */
export interface CliHost {
  /** The packs offered in the picker, and the icons of each. */
  packs(): readonly string[];
  namesOf(pack: string): readonly string[];
  exists(icon: string): boolean;
  /** Gives the file or folder at the path an icon, or takes it away. False: nothing is at that path. */
  apply(path: string, choice: IconChoice | null): Promise<boolean>;
}

type Params = Readonly<Record<string, string>>;

/** `icon-atlas:search`: the names of the icons that match, one a line, as `icon-atlas:set` and the note properties take them. */
export function searchCommand(host: CliHost, params: Params): string {
  const query = params.query ?? '';
  if (query.trim() === '') return 'Error: query is missing.';
  const limit = params.limit === undefined ? SEARCH_LIMIT : Number(params.limit);
  if (!Number.isInteger(limit) || limit < 1) return 'Error: limit must be a positive whole number.';
  const packs = host.packs();
  if (params.pack !== undefined && !packs.includes(params.pack)) return `Error: no such pack. Packs: ${packs.join(', ')}.`;

  const entries: SearchEntry[] = [];
  for (const pack of params.pack === undefined ? packs : [params.pack]) {
    for (const name of host.namesOf(pack)) entries.push({ id: iconId(pack, name), name: name.toLowerCase() });
  }
  const found = searchIcons(entries, query);
  if (found.length === 0) return 'No icons found.';
  const lines = found.slice(0, limit).map((entry) => formatIconValue(entry.id));
  if (found.length > limit) lines.push(`(${found.length - limit} more; raise limit or narrow the query)`);
  return lines.join('\n');
}

/** `icon-atlas:set`: the icon of a file or a folder. */
export async function setCommand(host: CliHost, params: Params): Promise<string> {
  const { path, icon, color } = params;
  if (!path) return 'Error: path is missing.';
  const id = parseIconValue(icon);
  if (id === null || !host.exists(id)) return `Error: no such icon: ${icon ?? ''}. Find one with icon-atlas:search.`;
  const parsedColor = parseColorValue(color);
  if (color !== undefined && parsedColor === undefined) {
    return `Error: no such color: ${color}. Use red, orange, yellow, green, cyan, blue, purple, pink or a value like #7c3aed.`;
  }
  const choice: IconChoice = parsedColor === undefined ? { icon: id } : { icon: id, color: parsedColor };
  return (await host.apply(path, choice)) ? `${path}: ${formatIconValue(id)}` : notFound(path);
}

/** `icon-atlas:remove`: back to the automatic icon, if there is one. */
export async function removeCommand(host: CliHost, params: Params): Promise<string> {
  const { path } = params;
  if (!path) return 'Error: path is missing.';
  return (await host.apply(path, null)) ? `${path}: icon removed` : notFound(path);
}

function notFound(path: string): string {
  return `Error: nothing in the vault at ${path}.`;
}
