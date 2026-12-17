// Types of packs.js, which scripts/build-packs.mjs generates.
import type { PackInfo } from '../icons/types';

export const PACK_INFO: readonly PackInfo[];
/** Deflated, base64-encoded Iconify JSON of each pack, by pack id. */
export const PACK_DATA: Readonly<Record<string, string>>;
/** Deflated, base64-encoded list of the icon names of each pack, one per line, by pack id. */
export const PACK_NAMES: Readonly<Record<string, string>>;
