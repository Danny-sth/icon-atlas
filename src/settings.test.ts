import { describe, expect, it } from 'vitest';
import { addMissing, DEFAULT_DATA, RECENT_LIMIT, rememberRecent, withDefaults } from './settings';

describe('withDefaults', () => {
  it('gives the defaults when nothing is stored', () => {
    expect(withDefaults(null)).toEqual(DEFAULT_DATA);
  });

  it('keeps stored values and fills the rest', () => {
    const data = withDefaults({ autoFiles: false, icons: { 'a.md': { icon: 'tabler:home' } } });
    expect(data.autoFiles).toBe(false);
    expect(data.autoFolders).toBe(true);
    expect(data.icons).toEqual({ 'a.md': { icon: 'tabler:home' } });
  });

  it('never hands out the shared default collections', () => {
    const pristine = JSON.stringify(DEFAULT_DATA);
    const data = withDefaults(null);
    data.icons['a.md'] = { icon: 'tabler:home' };
    data.tags.book = { icon: 'tabler:book' };
    data.properties.status = { icon: 'tabler:flag' };
    data.rules.push({ kind: 'tag', pattern: 'book', target: 'all', choice: { icon: 'tabler:book' } });
    data.recent.push('tabler:home');
    data.disabledPacks.push('ph');
    expect(JSON.stringify(DEFAULT_DATA)).toBe(pristine);
  });

  it('copies stored rules, so editing one does not touch what was loaded', () => {
    const stored = { rules: [{ kind: 'folder' as const, pattern: 'Work', target: 'all' as const, choice: { icon: 'tabler:briefcase' } }] };
    withDefaults(stored).rules[0].pattern = 'Job';
    expect(stored.rules[0].pattern).toBe('Work');
  });
});

describe('rememberRecent', () => {
  it('puts the icon first and drops its older entry', () => {
    expect(rememberRecent(['a', 'b', 'c'], 'c')).toEqual(['c', 'a', 'b']);
  });

  it('keeps the list within the limit', () => {
    const full = Array.from({ length: RECENT_LIMIT }, (_, index) => `icon-${index}`);
    const next = rememberRecent(full, 'new');
    expect(next.length).toBe(RECENT_LIMIT);
    expect(next[0]).toBe('new');
    expect(next).not.toContain(`icon-${RECENT_LIMIT - 1}`);
  });
});

describe('addMissing', () => {
  it('adds new entries, keeps the ones already there, and counts what it added', () => {
    const into = { a: 1, b: 2 };
    expect(addMissing(into, { b: 20, c: 30 })).toBe(1);
    expect(into).toEqual({ a: 1, b: 2, c: 30 });
  });
});
