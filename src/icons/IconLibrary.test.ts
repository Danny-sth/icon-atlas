import { describe, expect, it } from 'vitest';
import { AUTO_EXTENSIONS, AUTO_FILE_NAMES, AUTO_FOLDERS, AUTO_PACK } from '../generated/auto';
import { PACK_DATA, PACK_INFO, PACK_NAMES } from '../generated/packs';
import { IconLibrary, iconId, splitIconId } from './IconLibrary';

const library = new IconLibrary(PACK_INFO, PACK_DATA, PACK_NAMES);

describe('icon ids', () => {
  it('split into pack and name at the first colon', () => {
    expect(splitIconId('tabler:home')).toEqual({ pack: 'tabler', name: 'home' });
    expect(iconId('tabler', 'home')).toBe('tabler:home');
  });

  it('are rejected without a pack or a name', () => {
    expect(splitIconId('home')).toBeNull();
    expect(splitIconId(':home')).toBeNull();
    expect(splitIconId('tabler:')).toBeNull();
  });
});

describe('the bundled packs', () => {
  it.each(PACK_INFO)('$name decodes and holds the number of icons it declares', (pack) => {
    const names = library.namesOf(pack.id);
    expect(names.length).toBe(pack.count);
    expect(names.length).toBeGreaterThan(100);
  });

  it.each(PACK_INFO)('$name lists its icons sorted and without duplicates', (pack) => {
    const names = library.namesOf(pack.id);
    expect([...new Set(names)].sort()).toEqual(names);
  });

  it.each(PACK_INFO)('every icon of $name can be drawn', (pack) => {
    for (const name of library.namesOf(pack.id)) {
      const markup = library.markup(iconId(pack.id, name));
      expect(markup, name).not.toBeNull();
      expect(markup?.body.length, name).toBeGreaterThan(0);
      expect(markup?.viewBox, name).toMatch(/^-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+$/);
    }
  });

  it.each(PACK_INFO.filter((pack) => !pack.colored))('$name follows the text color', (pack) => {
    const names = library.namesOf(pack.id);
    const sample = names.filter((_, index) => index % 50 === 0);
    for (const name of sample) {
      expect(library.markup(iconId(pack.id, name))?.body, name).toContain('currentColor');
    }
  });

  it('gives icons drawn twice different element ids', () => {
    const withGradient = library.namesOf('fluent-color').find((name) => library.markup(iconId('fluent-color', name))?.body.includes('id="'));
    expect(withGradient).toBeDefined();
    const id = iconId('fluent-color', withGradient as string);
    expect(library.markup(id)?.body).not.toBe(library.markup(id)?.body);
  });

  it('knows nothing about packs and icons it does not hold', () => {
    expect(library.markup('nope:home')).toBeNull();
    expect(library.markup('tabler:no-such-icon-anywhere')).toBeNull();
    expect(library.has('tabler:no-such-icon-anywhere')).toBe(false);
    expect(library.namesOf('nope')).toEqual([]);
  });

  it('finds the expanded twin of a folder icon, when there is one', () => {
    expect(library.openVariant('material-icon-theme:folder-archive')).toBe('material-icon-theme:folder-archive-open');
    expect(library.openVariant('tabler:home')).toBeNull();
    // The twin is drawn with its folder, never offered on its own.
    expect(library.namesOf('material-icon-theme')).not.toContain('folder-archive-open');
  });
});

describe('the automatic icon tables', () => {
  it.each([
    ['folders', AUTO_FOLDERS],
    ['file names', AUTO_FILE_NAMES],
    ['extensions', AUTO_EXTENSIONS],
  ])('%s only name icons that exist', (_, table) => {
    expect(Object.keys(table).length).toBeGreaterThan(100);
    for (const [key, icon] of Object.entries(table)) {
      expect(library.has(iconId(AUTO_PACK, icon)), `${key} -> ${icon}`).toBe(true);
    }
  });

  it('covers the folders a note vault usually has', () => {
    for (const name of ['projects', 'archive', 'journal', 'daily', 'templates', 'attachments', 'inbox', 'books', 'work', 'personal']) {
      expect(AUTO_FOLDERS[name], name).toBeDefined();
    }
  });
});
