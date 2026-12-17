import type { IconChoice } from '../icons/types';
import type { BookmarkTarget } from './bookmarks';
import type { RowKind } from './RowDecorator';

/** What the rows need to know; the plugin answers. */
export interface RowSources {
  ofPath(path: string, isFolder: boolean): IconChoice | null;
  ofTag(tag: string): IconChoice | null;
  ofProperty(name: string): IconChoice | null;
  /** What the bookmark listed under this place in the Bookmarks view points at. */
  ofBookmark(place: string): BookmarkTarget | null;
}

const FOLDER_TITLE_CLASS = 'nav-folder-title';

function plain(choice: IconChoice | null): { choice: IconChoice; isFolder: boolean } | null {
  return choice ? { choice, isFolder: false } : null;
}

function before(element: Element | null): { before: Element } | null {
  return element ? { before: element } : null;
}

function inside(element: Element | null): { inside: Element } | null {
  return element ? { inside: element } : null;
}

/** A file or a folder in the file explorer. The row carries its path in the documented `data-path` attribute. */
export function explorerRows(sources: RowSources): RowKind {
  return {
    selector: '.nav-file-title, .nav-folder-title',
    attributes: ['data-path'],
    resolve: (row) => {
      const path = row.dataset.path;
      if (path === undefined) return null;
      const isFolder = row.classList.contains(FOLDER_TITLE_CLASS);
      const choice = sources.ofPath(path, isFolder);
      return choice ? { choice, isFolder } : null;
    },
    place: (row) => before(row.querySelector('.nav-file-title-content, .nav-folder-title-content')),
  };
}

/** A tag in the Tags view. The row spells the tag out: the tags above it, then its own name. */
export function tagRows(sources: RowSources): RowKind {
  return {
    selector: '.tag-pane-tag',
    resolve: (row) => plain(sources.ofTag(row.querySelector('.tree-item-inner')?.textContent ?? '')),
    place: (row) => before(row.querySelector('.tree-item-inner')),
  };
}

/** A property in the list of all properties. */
export function propertyListRows(sources: RowSources): RowKind {
  return {
    selector: '.tree-item-self',
    resolve: (row) => plain(sources.ofProperty(row.querySelector('.tree-item-inner')?.textContent ?? '')),
    place: (row) => inside(row.querySelector('.tree-item-icon')),
  };
}

/** A property of a note, in the note itself or in the sidebar. */
export function notePropertyRows(sources: RowSources): RowKind {
  return {
    selector: '.metadata-property',
    attributes: ['data-property-key'],
    resolve: (row) => plain(sources.ofProperty(row.dataset.propertyKey ?? '')),
    place: (row) => inside(row.querySelector('.metadata-property-icon')),
  };
}

/** A bookmark of a file or a folder: it shows the icon of what it points at. */
export function bookmarkRows(sources: RowSources): RowKind {
  return {
    selector: '.tree-item-self.bookmark',
    resolve: (row) => {
      const target = sources.ofBookmark(row.parentElement?.dataset.path ?? '');
      const choice = target ? sources.ofPath(target.path, target.isFolder) : null;
      return target && choice ? { choice, isFolder: target.isFolder } : null;
    },
    place: (row) => inside(row.querySelector('.tree-item-icon:not(.collapse-icon)')),
  };
}
