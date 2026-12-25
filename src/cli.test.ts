import { describe, expect, it } from 'vitest';
import { removeCommand, searchCommand, setCommand, type CliHost } from './cli';
import type { IconChoice } from './icons/types';

const NAMES: Record<string, string[]> = { tabler: ['book', 'book-2', 'notebook', 'star'], ph: ['book', 'moon'] };

function host(): CliHost & { applied: [string, IconChoice | null][] } {
  const applied: [string, IconChoice | null][] = [];
  return {
    applied,
    packs: () => Object.keys(NAMES),
    namesOf: (pack) => NAMES[pack] ?? [],
    exists: (icon) => icon.startsWith('emoji:') || (NAMES[icon.split(':')[0]] ?? []).includes(icon.split(':')[1]),
    apply: async (path, choice) => {
      if (path === 'Missing') return false;
      applied.push([path, choice]);
      return true;
    },
  };
}

describe('icon-atlas:search', () => {
  it('lists matches from every pack, best first, in the form a note property takes', () => {
    expect(searchCommand(host(), { query: 'book' }).split('\n')).toEqual(['tabler/book', 'ph/book', 'tabler/book-2', 'tabler/notebook']);
  });

  it('keeps to one pack and to the limit, and says that there is more', () => {
    expect(searchCommand(host(), { query: 'book', pack: 'ph' })).toBe('ph/book');
    expect(searchCommand(host(), { query: 'book', limit: '1' })).toBe('tabler/book\n(3 more; raise limit or narrow the query)');
  });

  it('says what is wrong', () => {
    expect(searchCommand(host(), {})).toMatch(/^Error: query/);
    expect(searchCommand(host(), { query: 'book', limit: 'x' })).toMatch(/^Error: limit/);
    expect(searchCommand(host(), { query: 'book', pack: 'nope' })).toBe('Error: no such pack. Packs: tabler, ph.');
    expect(searchCommand(host(), { query: 'zebra' })).toBe('No icons found.');
  });
});

describe('icon-atlas:set and icon-atlas:remove', () => {
  it('sets an icon with and without a color, and an emoji', async () => {
    const h = host();
    expect(await setCommand(h, { path: 'Projects', icon: 'tabler/book', color: 'Blue' })).toBe('Projects: tabler/book');
    await setCommand(h, { path: 'a.md', icon: 'ph:moon' });
    await setCommand(h, { path: 'b.md', icon: '📚' });
    expect(h.applied).toEqual([
      ['Projects', { icon: 'tabler:book', color: 'blue' }],
      ['a.md', { icon: 'ph:moon' }],
      ['b.md', { icon: 'emoji:📚' }],
    ]);
  });

  it('changes nothing when the icon, the color or the path does not exist', async () => {
    const h = host();
    expect(await setCommand(h, { path: 'Projects', icon: 'tabler/nope' })).toMatch(/^Error: no such icon/);
    expect(await setCommand(h, { path: 'Projects' })).toMatch(/^Error: no such icon/);
    expect(await setCommand(h, { path: 'Projects', icon: 'ph/book', color: 'mauve' })).toMatch(/^Error: no such color/);
    expect(await setCommand(h, { path: 'Missing', icon: 'ph/book' })).toMatch(/^Error: nothing in the vault/);
    expect(await setCommand(h, { icon: 'ph/book' })).toMatch(/^Error: path/);
    expect(h.applied).toEqual([]);
  });

  it('removes an icon', async () => {
    const h = host();
    expect(await removeCommand(h, { path: 'Projects' })).toBe('Projects: icon removed');
    expect(h.applied).toEqual([['Projects', null]]);
    expect(await removeCommand(h, { path: 'Missing' })).toMatch(/^Error/);
  });
});
