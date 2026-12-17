/** A bookmark as the Bookmarks core plugin keeps it. Only the fields read here. */
export interface BookmarkItem {
  type: string;
  title?: string;
  path?: string;
  items?: BookmarkItem[];
}

export interface BookmarkTarget {
  path: string;
  isFolder: boolean;
}

/** The title a bookmark of a file or a folder is listed under when it was given none: the name without the extension. */
function defaultTitle(path: string, isFolder: boolean): string {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  return isFolder || dot <= 0 ? name : name.slice(0, dot);
}

/**
 * Maps the bookmarks of files and folders to what they point at. The key is the place of
 * a bookmark in the list: the titles of the groups above it and its own, joined by `/`,
 * which is what a row of the Bookmarks view carries.
 */
export function bookmarkTargets(items: readonly BookmarkItem[], prefix = ''): Map<string, BookmarkTarget> {
  const targets = new Map<string, BookmarkTarget>();
  for (const item of items) {
    if (item.type === 'group') {
      if (item.title === undefined || !item.items) continue;
      for (const [key, target] of bookmarkTargets(item.items, `${prefix}${item.title}/`)) targets.set(key, target);
    } else if ((item.type === 'file' || item.type === 'folder') && item.path !== undefined && !item.path.includes('#')) {
      const isFolder = item.type === 'folder';
      const title = item.title === undefined || item.title === '' ? defaultTitle(item.path, isFolder) : item.title;
      targets.set(prefix + title, { path: item.path, isFolder });
    }
  }
  return targets;
}
