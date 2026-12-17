import { describe, expect, it } from 'vitest';
import { bookmarkTargets } from './bookmarks';

describe('bookmarkTargets', () => {
  it('lists files and folders under their titles', () => {
    const targets = bookmarkTargets([
      { type: 'file', path: 'Notes/Plan.md' },
      { type: 'folder', path: 'Work/Projects' },
      { type: 'file', path: 'Books/Quotes.md', title: 'Best quotes' },
    ]);
    expect(Object.fromEntries(targets)).toEqual({
      'Plan': { path: 'Notes/Plan.md', isFolder: false },
      'Projects': { path: 'Work/Projects', isFolder: true },
      'Best quotes': { path: 'Books/Quotes.md', isFolder: false },
    });
  });

  it('follows groups, at any depth', () => {
    const targets = bookmarkTargets([
      { type: 'group', title: 'Reading', items: [{ type: 'group', title: '2026', items: [{ type: 'file', path: 'Dune.md' }] }] },
    ]);
    expect([...targets.keys()]).toEqual(['Reading/2026/Dune']);
  });

  it('keeps the name of a folder whole and of a file without its extension', () => {
    const targets = bookmarkTargets([{ type: 'folder', path: 'v1.2' }, { type: 'file', path: 'report.final.pdf' }]);
    expect([...targets.keys()]).toEqual(['v1.2', 'report.final']);
  });

  it('passes over searches, headings and other kinds of bookmarks', () => {
    const targets = bookmarkTargets([
      { type: 'search', title: 'todo' },
      { type: 'file', path: 'Plan.md#Goals' },
      { type: 'group', title: 'Empty' },
      { type: 'file' },
    ]);
    expect(targets.size).toBe(0);
  });
});
