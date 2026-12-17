import { describe, expect, it } from 'vitest';
import { DEFAULT_DATA, RECENT_LIMIT, rememberRecent, withDefaults } from './settings';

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
    const data = withDefaults(null);
    data.icons['a.md'] = { icon: 'tabler:home' };
    data.recent.push('tabler:home');
    data.disabledPacks.push('ph');
    expect(DEFAULT_DATA).toEqual({ autoFolders: true, autoFiles: true, showInTabs: true, disabledPacks: [], icons: {}, recent: [] });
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
