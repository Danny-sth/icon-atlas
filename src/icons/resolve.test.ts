import { describe, expect, it } from 'vitest';
import { resolveIcon, type IconSources } from './resolve';
import type { IconChoice } from './types';

function sources(over: Partial<IconSources> & { pickedAt?: Record<string, IconChoice> } = {}): IconSources {
  const pickedAt = over.pickedAt ?? {};
  return {
    ofNote: () => null,
    picked: (path) => pickedAt[path],
    ofFolder: () => null,
    rules: [],
    subject: (path, isFolder) => ({ path, isFolder, tags: [], properties: {} }),
    inherit: false,
    automatic: () => null,
    exists: () => true,
    ...over,
  };
}

const note = { icon: 'a:note' };
const picked = { icon: 'a:picked' };
const ruled = { icon: 'a:ruled' };

describe('resolveIcon', () => {
  it('prefers what the note says, then the pick, then a rule, then the automatic icon', () => {
    const all = sources({
      ofNote: () => note,
      pickedAt: { 'Daily/a.md': picked },
      rules: [{ kind: 'folder', pattern: 'Daily', target: 'all', choice: ruled }],
      automatic: () => 'a:auto',
    });
    expect(resolveIcon(all, 'Daily/a.md', false)).toBe(note);
    expect(resolveIcon({ ...all, ofNote: () => null }, 'Daily/a.md', false)).toBe(picked);
    expect(resolveIcon({ ...all, ofNote: () => null, picked: () => undefined }, 'Daily/a.md', false)).toBe(ruled);
    expect(resolveIcon({ ...all, ofNote: () => null, picked: () => undefined, rules: [] }, 'Daily/a.md', false)).toEqual({ icon: 'a:auto' });
  });

  it('returns nothing when no source has an icon', () => {
    expect(resolveIcon(sources(), 'a.md', false)).toBeNull();
  });

  it('never asks a folder for a note’s properties', () => {
    const asked: string[] = [];
    resolveIcon(sources({ ofNote: (path) => (asked.push(path), note) }), 'Daily', true);
    expect(asked).toEqual([]);
  });

  it('takes the icon a note inside names for the folder, after the pick and before the rules', () => {
    const named = { icon: 'a:named' };
    const rules = [{ kind: 'name' as const, pattern: 'Daily', target: 'all' as const, choice: ruled }];
    const all = sources({ ofFolder: (path) => (path === 'Daily' ? named : null), pickedAt: { Daily: picked }, rules });
    expect(resolveIcon(all, 'Daily', true)).toBe(picked);
    expect(resolveIcon({ ...all, picked: () => undefined }, 'Daily', true)).toBe(named);
    expect(resolveIcon({ ...all, picked: () => undefined, exists: (icon) => icon !== 'a:named' }, 'Daily', true)).toBe(ruled);
    expect(resolveIcon({ ...all, picked: () => undefined, rules: [], inherit: true }, 'Daily/a.png', false)).toBe(named);
    expect(resolveIcon({ ...all, picked: () => undefined, rules: [] }, 'Daily/a.png', false)).toBeNull();
  });

  it('does not build a rule subject when there are no rules', () => {
    let built = 0;
    resolveIcon(sources({ subject: (path, isFolder) => (built++, { path, isFolder, tags: [], properties: {} }) }), 'a.md', false);
    expect(built).toBe(0);
  });

  describe('with inheritance on', () => {
    const inheriting = sources({ inherit: true, pickedAt: { Work: picked, 'Work/Clients/Acme': note } });

    it('gives a file the icon picked for the nearest folder above it', () => {
      expect(resolveIcon(inheriting, 'Work/plan.md', false)).toBe(picked);
      expect(resolveIcon(inheriting, 'Work/Clients/list.md', false)).toBe(picked);
      expect(resolveIcon(inheriting, 'Work/Clients/Acme/brief.md', false)).toBe(note);
    });

    it('leaves folders and files outside alone', () => {
      expect(resolveIcon(inheriting, 'Work/Clients', true)).toBeNull();
      expect(resolveIcon(inheriting, 'Home/plan.md', false)).toBeNull();
      expect(resolveIcon(inheriting, 'plan.md', false)).toBeNull();
    });

    it('lets a rule win over the folder above', () => {
      const withRule = { ...inheriting, rules: [{ kind: 'name' as const, pattern: 'plan', target: 'files' as const, choice: ruled }] };
      expect(resolveIcon(withRule, 'Work/plan.md', false)).toBe(ruled);
    });

    it('wins over the automatic icon', () => {
      expect(resolveIcon({ ...inheriting, automatic: () => 'a:auto' }, 'Work/scan.pdf', false)).toBe(picked);
    });
  });

  it('does not inherit when inheritance is off', () => {
    expect(resolveIcon(sources({ pickedAt: { Work: picked } }), 'Work/plan.md', false)).toBeNull();
  });

  it('passes over an icon that does not exist, at every step', () => {
    const all = sources({
      ofNote: () => note,
      pickedAt: { 'Daily/a.md': picked, Daily: { icon: 'a:folder' } },
      rules: [
        { kind: 'folder', pattern: 'Daily', target: 'all', choice: { icon: 'a:gone' } },
        { kind: 'folder', pattern: 'Daily', target: 'all', choice: ruled },
      ],
      inherit: true,
      automatic: () => 'a:auto',
    });
    const without = (...gone: string[]): IconSources => ({ ...all, exists: (icon) => !gone.includes(icon) });
    expect(resolveIcon(without('a:note'), 'Daily/a.md', false)).toBe(picked);
    expect(resolveIcon(without('a:note', 'a:picked', 'a:gone'), 'Daily/a.md', false)).toBe(ruled);
    expect(resolveIcon(without('a:note', 'a:picked', 'a:gone', 'a:ruled'), 'Daily/a.md', false)).toEqual({ icon: 'a:folder' });
    expect(resolveIcon(without('a:note', 'a:picked', 'a:gone', 'a:ruled', 'a:folder'), 'Daily/a.md', false)).toEqual({ icon: 'a:auto' });
  });
});
