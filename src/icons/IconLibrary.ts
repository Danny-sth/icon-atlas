import { getIconData, iconToSVG, replaceIDs } from '@iconify/utils';
import type { IconifyJSON } from '@iconify/types';
import { inflateSync, strFromU8 } from 'fflate';
import type { IconMarkup, PackInfo } from './types';

/** The suffix a pack gives to the "expanded" twin of a folder icon. */
const OPEN_SUFFIX = '-open';

export function iconId(pack: string, name: string): string {
  return `${pack}:${name}`;
}

export function splitIconId(id: string): { pack: string; name: string } | null {
  const colon = id.indexOf(':');
  if (colon <= 0 || colon === id.length - 1) return null;
  return { pack: id.slice(0, colon), name: id.slice(colon + 1) };
}

function decodeBase64(text: string): Uint8Array {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function inflateText(encoded: string): string {
  return strFromU8(inflateSync(decodeBase64(encoded)));
}

/**
 * The bundled packs. Each one stays a compressed string until an icon from it is first
 * asked for, so a vault pays only for the packs it uses.
 */
export class IconLibrary {
  private readonly decoded = new Map<string, IconifyJSON>();
  private readonly names = new Map<string, string[]>();

  constructor(
    readonly packs: readonly PackInfo[],
    private readonly data: Readonly<Record<string, string>>,
    private readonly nameLists: Readonly<Record<string, string>>,
  ) {}

  pack(id: string): PackInfo | undefined {
    return this.packs.find((pack) => pack.id === id);
  }

  /** Every icon of a pack that can be picked, sorted. Reading the list does not unpack the pack. */
  namesOf(packId: string): readonly string[] {
    let names = this.names.get(packId);
    if (!names) {
      const encoded = this.nameLists[packId];
      names = encoded === undefined ? [] : inflateText(encoded).split('\n');
      this.names.set(packId, names);
    }
    return names;
  }

  has(id: string): boolean {
    const parts = splitIconId(id);
    if (!parts) return false;
    const json = this.load(parts.pack);
    return json !== null && (json.icons[parts.name] !== undefined || json.aliases?.[parts.name] !== undefined);
  }

  /** The icon a folder shows while expanded, when its pack has one. */
  openVariant(id: string): string | null {
    const open = id + OPEN_SUFFIX;
    return this.has(open) ? open : null;
  }

  markup(id: string): IconMarkup | null {
    const parts = splitIconId(id);
    if (!parts) return null;
    const json = this.load(parts.pack);
    if (!json) return null;
    const data = getIconData(json, parts.name);
    if (!data) return null;
    const svg = iconToSVG(data);
    // Gradients and clip paths are referenced by id; ids must not collide between icons on a page.
    return { body: replaceIDs(svg.body), viewBox: svg.attributes.viewBox };
  }

  private load(packId: string): IconifyJSON | null {
    const cached = this.decoded.get(packId);
    if (cached) return cached;
    const encoded = this.data[packId];
    if (encoded === undefined) return null;
    const json = JSON.parse(inflateText(encoded)) as IconifyJSON;
    this.decoded.set(packId, json);
    return json;
  }
}
