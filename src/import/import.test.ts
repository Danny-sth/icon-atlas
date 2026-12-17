import { describe, expect, it } from 'vitest';
import { convertIconic } from './iconic';
import { convertIconize } from './iconize';
import { nameLookup, squash } from './shared';

const lookup = nameLookup((pack) => {
  if (pack === 'lucide') return ['arrow-up-right', 'book', 'building-2', 'home'];
  if (pack === 'tabler') return ['book', 'brand-github'];
  return [];
});

describe('squash', () => {
  it('reduces differently spelled names to the same text', () => {
    expect(squash('ArrowUpRight')).toBe(squash('arrow-up-right'));
    expect(squash('Building2')).toBe(squash('building-2'));
  });
});

describe('nameLookup', () => {
  it('finds a name by its squashed form, within one pack', () => {
    expect(lookup('lucide', 'arrowupright')).toBe('arrow-up-right');
    expect(lookup('tabler', 'arrowupright')).toBeNull();
    expect(lookup('nowhere', 'book')).toBeNull();
  });
});

describe('convertIconize', () => {
  it('maps Lucide, Tabler and Feather icons by name', () => {
    const { icons, skipped } = convertIconize(
      { 'Projects': 'LiArrowUpRight', 'Work/Office.md': 'LiBuilding2', 'Code': 'TiBrandGithub', 'Old': 'FiHome' },
      lookup,
    );
    expect(icons).toEqual({
      'Projects': { icon: 'lucide:arrow-up-right' },
      'Work/Office.md': { icon: 'lucide:building-2' },
      'Code': { icon: 'tabler:brand-github' },
      'Old': { icon: 'lucide:home' },
    });
    expect(skipped).toBe(0);
  });

  it('keeps emoji and colors', () => {
    const { icons } = convertIconize({ 'Books': '📚', 'Notes': { iconName: 'LiBook', iconColor: '#FF0000' } }, lookup);
    expect(icons).toEqual({ 'Books': { icon: 'emoji:📚' }, 'Notes': { icon: 'lucide:book', color: '#ff0000' } });
  });

  it('counts icons from packs that have no counterpart, and icons that no longer exist', () => {
    const { icons, skipped } = convertIconize({ 'a': 'FasHouse', 'b': 'RiHomeLine', 'c': 'LiNoSuchIcon' }, lookup);
    expect(icons).toEqual({});
    expect(skipped).toBe(3);
  });

  it('leaves out Iconize’s own settings and folders without an icon of their own', () => {
    const { icons, skipped } = convertIconize(
      { settings: { fontSize: 16, rules: [] }, 'Inherit': { iconName: null, inheritanceIcon: 'LiBook' } },
      lookup,
    );
    expect(icons).toEqual({});
    expect(skipped).toBe(0);
  });

  it('survives data of an unexpected shape', () => {
    expect(convertIconize(null, lookup).icons).toEqual({});
    expect(convertIconize([], lookup).icons).toEqual({});
    expect(convertIconize({ a: 5, b: ['LiBook'] }, lookup).icons).toEqual({});
  });
});

describe('convertIconize rules', () => {
  const rulesOf = (rules: unknown[]) => convertIconize({ settings: { rules } }, lookup);

  it('turns a rule into a rule on the name, in Iconize’s order', () => {
    const found = rulesOf([
      { rule: '\\.pdf$', icon: 'LiBook', order: 2, for: 'files', color: '#ff0000' },
      { rule: '^Meeting', icon: 'LiHome', order: 1 },
    ]);
    expect(found.rules).toEqual([
      { kind: 'name', pattern: '/^Meeting/', target: 'all', choice: { icon: 'lucide:home' } },
      { kind: 'name', pattern: '/\\.pdf$/', target: 'files', choice: { icon: 'lucide:book', color: '#ff0000' } },
    ]);
    expect(found.skipped).toBe(0);
  });

  it('reads text that is no regular expression as a piece of the name', () => {
    expect(rulesOf([{ rule: 'draft (', icon: 'LiBook', order: 0, for: 'folders' }]).rules).toEqual([
      { kind: 'name', pattern: '*draft (*', target: 'folders', choice: { icon: 'lucide:book' } },
    ]);
  });

  it('counts rules on the whole path, with an unknown icon, or of an unexpected shape', () => {
    const found = rulesOf([{ rule: 'a/b', icon: 'LiBook', order: 0, useFilePath: true }, { rule: 'x', icon: 'SiGithub', order: 0 }, 7]);
    expect(found.rules).toEqual([]);
    expect(found.skipped).toBe(3);
  });

  it('does not take a longer prefix for a shorter one', () => {
    expect(convertIconize({ a: 'LibHome', b: 'Li' }, lookup)).toMatchObject({ icons: {}, skipped: 2 });
  });
});

describe('convertIconic', () => {
  it('reads files, tags and properties', () => {
    const result = convertIconic({
      fileIcons: { 'Projects': { icon: 'lucide-rocket', color: 'red' }, 'a.md': { icon: '🧪' } },
      tagIcons: { book: { icon: 'lucide-book', color: '#00ff00' } },
      propertyIcons: { status: { icon: 'lucide-flag' } },
      ribbonIcons: { x: { icon: 'lucide-star' } },
    });
    expect(result.icons).toEqual({ 'Projects': { icon: 'lucide:rocket', color: 'red' }, 'a.md': { icon: 'emoji:🧪' } });
    expect(result.tags).toEqual({ book: { icon: 'lucide:book', color: '#00ff00' } });
    expect(result.properties).toEqual({ status: { icon: 'lucide:flag' } });
    expect(result.skipped).toBe(0);
  });

  it('drops a color it has no name for and keeps the icon', () => {
    expect(convertIconic({ fileIcons: { a: { icon: 'lucide-book', color: 'gray' } } }).icons).toEqual({ a: { icon: 'lucide:book' } });
  });

  it('passes over entries that only tint a default icon, and counts unreadable icons', () => {
    const result = convertIconic({ fileIcons: { a: { color: 'red' }, b: { icon: 'not an icon' }, c: 7 } });
    expect(result.icons).toEqual({});
    expect(result.skipped).toBe(1);
  });

  it('survives data of an unexpected shape', () => {
    expect(convertIconic('nope').icons).toEqual({});
    expect(convertIconic({ fileIcons: [] }).icons).toEqual({});
  });
});
