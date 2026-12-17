import { iconId } from './IconLibrary';

/** The tables that map folder names, file names and extensions to icon names of one pack. */
export interface AutoTables {
  pack: string;
  folders: Readonly<Record<string, string>>;
  fileNames: Readonly<Record<string, string>>;
  extensions: Readonly<Record<string, string>>;
}

/** Notes are the vault itself; giving each one the same badge only adds noise. A note still gets an icon by its exact name. */
const UNMARKED_EXTENSIONS = new Set(['md']);

/**
 * The name a path is looked up by: its last part in lower case and in composed Unicode form
 * (some file systems store "й" as two code points), with "ё" read as "е", as Russian
 * names are commonly typed either way.
 */
function baseName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1).normalize('NFC').toLowerCase().replace(/ё/g, 'е');
}

function own(table: Readonly<Record<string, string>>, key: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
}

/** The automatic icon of a folder: decided by its own name, whatever its parents are. */
export function autoFolderIcon(tables: AutoTables, path: string): string | null {
  const icon = own(tables.folders, baseName(path));
  return icon === undefined ? null : iconId(tables.pack, icon);
}

/**
 * The automatic icon of a file: an exact file name wins, then the longest matching
 * extension (`archive.tar.gz` tries `tar.gz` before `gz`).
 */
export function autoFileIcon(tables: AutoTables, path: string): string | null {
  const name = baseName(path);
  const byName = own(tables.fileNames, name);
  if (byName !== undefined) return iconId(tables.pack, byName);

  for (let dot = name.indexOf('.'); dot !== -1; dot = name.indexOf('.', dot + 1)) {
    const extension = name.slice(dot + 1);
    if (UNMARKED_EXTENSIONS.has(extension)) return null;
    const icon = own(tables.extensions, extension);
    if (icon !== undefined) return iconId(tables.pack, icon);
  }
  return null;
}
