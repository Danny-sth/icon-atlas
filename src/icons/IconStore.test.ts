import { describe, expect, it } from 'vitest';
import { IconStore } from './IconStore';
import type { IconChoice } from './types';

const home: IconChoice = { icon: 'tabler:home' };
const star: IconChoice = { icon: 'ph:star', color: 'yellow' };

describe('IconStore', () => {
  it('returns what was set and nothing for an unknown path', () => {
    const store = new IconStore({});
    store.set('Notes/Plan.md', home);
    expect(store.get('Notes/Plan.md')).toEqual(home);
    expect(store.get('Notes')).toBeUndefined();
  });

  it('does not mistake an object property for a choice', () => {
    expect(new IconStore({}).get('constructor')).toBeUndefined();
  });

  it('writes into the record it was given, so saving that record saves the choices', () => {
    const record: Record<string, IconChoice> = {};
    new IconStore(record).set('a.md', home);
    expect(record).toEqual({ 'a.md': home });
  });

  it('reports whether remove removed anything', () => {
    const store = new IconStore({ 'a.md': home });
    expect(store.remove('a.md')).toBe(true);
    expect(store.remove('a.md')).toBe(false);
  });

  it('moves the choice of a renamed file', () => {
    const store = new IconStore({ 'a.md': home });
    expect(store.rename('a.md', 'Folder/b.md')).toBe(true);
    expect(store.get('a.md')).toBeUndefined();
    expect(store.get('Folder/b.md')).toEqual(home);
  });

  it('moves the choices of everything inside a renamed folder', () => {
    const store = new IconStore({ Work: star, 'Work/a.md': home, 'Work/Sub/b.md': home, 'Workshop/c.md': star });
    expect(store.rename('Work', 'Archive/Work')).toBe(true);
    expect(store.get('Archive/Work')).toEqual(star);
    expect(store.get('Archive/Work/a.md')).toEqual(home);
    expect(store.get('Archive/Work/Sub/b.md')).toEqual(home);
    expect(store.get('Work/a.md')).toBeUndefined();
    // A sibling that merely starts with the same letters stays put.
    expect(store.get('Workshop/c.md')).toEqual(star);
  });

  it('reports a rename that touched nothing', () => {
    expect(new IconStore({ 'a.md': home }).rename('b.md', 'c.md')).toBe(false);
  });

  it('forgets a deleted folder with everything inside it, and only that', () => {
    const store = new IconStore({ Work: star, 'Work/a.md': home, 'Workshop/c.md': star });
    expect(store.delete('Work')).toBe(true);
    expect(store.get('Work')).toBeUndefined();
    expect(store.get('Work/a.md')).toBeUndefined();
    expect(store.get('Workshop/c.md')).toEqual(star);
    expect(store.delete('Work')).toBe(false);
  });
});
