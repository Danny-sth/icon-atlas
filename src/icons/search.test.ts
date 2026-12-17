import { describe, expect, it } from 'vitest';
import { searchIcons, type SearchEntry } from './search';

const entries: SearchEntry[] = ['home', 'home-2', 'smart-home', 'chrome', 'folder-home-open', 'star', 'star-filled', 'a-home'].map(
  (name) => ({ id: `t:${name}`, name }),
);
const names = (query: string): string[] => searchIcons(entries, query).map((entry) => entry.name);

describe('searchIcons', () => {
  it('returns everything, in order, for an empty query', () => {
    expect(names('')).toEqual(entries.map((entry) => entry.name));
    expect(names('   ')).toEqual(entries.map((entry) => entry.name));
  });

  it('puts the exact name first, then name prefixes, then word prefixes, then the rest', () => {
    expect(names('home')).toEqual(['home', 'home-2', 'a-home', 'smart-home', 'folder-home-open']);
    expect(names('rom')).toEqual(['chrome']);
  });

  it('breaks ties by the shorter name, then by the alphabet', () => {
    expect(names('ome')).toEqual(['home', 'a-home', 'chrome', 'home-2', 'smart-home', 'folder-home-open']);
  });

  it('requires every word of the query, in any order', () => {
    expect(names('open home')).toEqual(['folder-home-open']);
    expect(names('home star')).toEqual([]);
  });

  it('ignores case and treats dashes as spaces', () => {
    expect(names('Star-Filled')).toEqual(['star-filled']);
  });
});
