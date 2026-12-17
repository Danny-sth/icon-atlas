import { describe, expect, it } from 'vitest';
import { addMissingRules, describeRule, firstMatch, matchesRule, needsNoteFacts, renameInRules, type IconRule, type RuleSubject } from './rules';

const choice = { icon: 'tabler:star' };

function rule(kind: IconRule['kind'], pattern: string, target: IconRule['target'] = 'all'): IconRule {
  return { kind, pattern, target, choice };
}

function file(path: string, facts: Partial<RuleSubject> = {}): RuleSubject {
  return { path, isFolder: false, tags: [], properties: {}, ...facts };
}

function folder(path: string): RuleSubject {
  return { path, isFolder: true, tags: [], properties: {} };
}

describe('a folder rule', () => {
  it('covers what is inside the folder, at any depth', () => {
    expect(matchesRule(rule('folder', 'Daily'), file('Daily/2026-01-01.md'))).toBe(true);
    expect(matchesRule(rule('folder', 'Daily'), file('Daily/2026/01.md'))).toBe(true);
    expect(matchesRule(rule('folder', 'Daily'), folder('Daily/2026'))).toBe(true);
  });

  it('does not cover the folder itself or a folder that only starts the same', () => {
    expect(matchesRule(rule('folder', 'Daily'), folder('Daily'))).toBe(false);
    expect(matchesRule(rule('folder', 'Daily'), file('Daily notes/a.md'))).toBe(false);
  });

  it('tolerates slashes around the path', () => {
    expect(matchesRule(rule('folder', '/Work/Clients/'), file('Work/Clients/Acme.md'))).toBe(true);
  });

  it('can be limited to files or to folders', () => {
    expect(matchesRule(rule('folder', 'Daily', 'files'), folder('Daily/2026'))).toBe(false);
    expect(matchesRule(rule('folder', 'Daily', 'folders'), file('Daily/a.md'))).toBe(false);
    expect(matchesRule(rule('folder', 'Daily', 'folders'), folder('Daily/2026'))).toBe(true);
  });

  it('with an empty path covers the whole vault', () => {
    expect(matchesRule(rule('folder', '', 'files'), file('a.md'))).toBe(true);
  });
});

describe('a name rule', () => {
  it('matches the whole name with wildcards, case ignored', () => {
    expect(matchesRule(rule('name', 'meeting *'), file('Work/Meeting 12 May.md'))).toBe(true);
    expect(matchesRule(rule('name', '*.pdf'), file('Scan.PDF'))).toBe(true);
    expect(matchesRule(rule('name', '202?'), folder('Daily/2026'))).toBe(true);
    expect(matchesRule(rule('name', 'meeting'), file('Meeting notes.md'))).toBe(false);
  });

  it('lets a note be named without its extension', () => {
    expect(matchesRule(rule('name', 'README'), file('Docs/README.md'))).toBe(true);
    expect(matchesRule(rule('name', 'README'), file('Docs/README.txt'))).toBe(false);
  });

  it('treats the other characters of a wildcard pattern literally', () => {
    expect(matchesRule(rule('name', 'a+b (1)'), file('a+b (1).md'))).toBe(true);
    expect(matchesRule(rule('name', 'a.b'), file('axb.md'))).toBe(false);
  });

  it('accepts a regular expression between slashes', () => {
    expect(matchesRule(rule('name', '/^\\d{4}-\\d{2}-\\d{2}$/'), file('Daily/2026-01-31.md'))).toBe(true);
    expect(matchesRule(rule('name', '/^draft/i'), file('Draft of a plan.md'))).toBe(true);
    expect(matchesRule(rule('name', '/^draft/'), file('Draft of a plan.md'))).toBe(false);
  });

  it('matches nothing when the regular expression does not compile', () => {
    expect(matchesRule(rule('name', '/(/'), file('(.md'))).toBe(false);
  });

  it('respects the target', () => {
    expect(matchesRule(rule('name', 'Archive', 'folders'), file('Archive.md'))).toBe(false);
    expect(matchesRule(rule('name', 'Archive', 'folders'), folder('Old/Archive'))).toBe(true);
  });
});

describe('a tag rule', () => {
  it('matches a note with the tag or one nested under it', () => {
    expect(matchesRule(rule('tag', 'book'), file('a.md', { tags: ['Book'] }))).toBe(true);
    expect(matchesRule(rule('tag', '#book'), file('a.md', { tags: ['book/fiction'] }))).toBe(true);
    expect(matchesRule(rule('tag', 'book'), file('a.md', { tags: ['bookmark'] }))).toBe(false);
    expect(matchesRule(rule('tag', 'book/fiction'), file('a.md', { tags: ['book'] }))).toBe(false);
  });

  it('never matches a folder or an empty tag', () => {
    expect(matchesRule(rule('tag', 'book'), folder('book'))).toBe(false);
    expect(matchesRule(rule('tag', '#'), file('a.md', { tags: ['book'] }))).toBe(false);
  });
});

describe('a property rule', () => {
  it('with a key alone matches a note where the property has a value', () => {
    expect(matchesRule(rule('property', 'status'), file('a.md', { properties: { status: 'draft' } }))).toBe(true);
    expect(matchesRule(rule('property', 'status'), file('a.md', { properties: { status: '' } }))).toBe(false);
    expect(matchesRule(rule('property', 'status'), file('a.md', { properties: { status: [] } }))).toBe(false);
    expect(matchesRule(rule('property', 'status'), file('a.md', { properties: { status: false } }))).toBe(true);
    expect(matchesRule(rule('property', 'status'), file('a.md'))).toBe(false);
  });

  it('with a value compares it, case ignored, inside lists too', () => {
    expect(matchesRule(rule('property', 'status = Done'), file('a.md', { properties: { status: 'done' } }))).toBe(true);
    expect(matchesRule(rule('property', 'type=book'), file('a.md', { properties: { type: ['note', 'Book'] } }))).toBe(true);
    expect(matchesRule(rule('property', 'rating=5'), file('a.md', { properties: { rating: 5 } }))).toBe(true);
    expect(matchesRule(rule('property', 'done=true'), file('a.md', { properties: { done: true } }))).toBe(true);
    expect(matchesRule(rule('property', 'status=done'), file('a.md', { properties: { status: 'draft' } }))).toBe(false);
  });

  it('does not match properties every object has', () => {
    expect(matchesRule(rule('property', 'constructor'), file('a.md'))).toBe(false);
  });
});

describe('firstMatch', () => {
  it('returns the choice of the first rule that matches', () => {
    const rules: IconRule[] = [
      { ...rule('tag', 'book'), choice: { icon: 'tabler:book' } },
      { ...rule('folder', 'Reading'), choice: { icon: 'tabler:glasses' } },
    ];
    expect(firstMatch(rules, file('Reading/Dune.md', { tags: ['book'] }))).toEqual({ icon: 'tabler:book' });
    expect(firstMatch(rules, file('Reading/Notes.md'))).toEqual({ icon: 'tabler:glasses' });
    expect(firstMatch(rules, file('Other.md'))).toBeNull();
  });
});

describe('needsNoteFacts', () => {
  it('is true only when a rule reads tags or properties', () => {
    expect(needsNoteFacts([rule('folder', 'a'), rule('name', 'b')])).toBe(false);
    expect(needsNoteFacts([rule('folder', 'a'), rule('tag', 'b')])).toBe(true);
    expect(needsNoteFacts([rule('property', 'a')])).toBe(true);
  });
});

describe('renameInRules', () => {
  it('moves folder rules along with a renamed folder', () => {
    const rules = [rule('folder', 'Work'), rule('folder', 'Work/Clients'), rule('folder', 'Workshop'), rule('name', 'Work')];
    expect(renameInRules(rules, 'Work', 'Job')).toBe(true);
    expect(rules.map((item) => item.pattern)).toEqual(['Job', 'Job/Clients', 'Workshop', 'Work']);
  });

  it('reports when nothing changed', () => {
    expect(renameInRules([rule('folder', 'Work')], 'Home', 'House')).toBe(false);
  });
});

describe('describeRule', () => {
  it('puts a rule in words', () => {
    expect(describeRule(rule('folder', 'Daily', 'files'))).toBe('Files in “Daily”');
    expect(describeRule(rule('folder', '', 'all'))).toBe('Everything in the vault');
    expect(describeRule(rule('name', '*.pdf', 'files'))).toBe('Files named “*.pdf”');
    expect(describeRule(rule('tag', '#book'))).toBe('Notes tagged #book');
    expect(describeRule(rule('property', 'status=done'))).toBe('Notes with property “status=done”');
  });
});

describe('addMissingRules', () => {
  it('appends the rules that are not there yet and keeps the ones that are', () => {
    const own: IconRule[] = [{ kind: 'name', pattern: '*.pdf', target: 'files', choice: { icon: 'lucide:a' } }];
    const added = addMissingRules(own, [
      { kind: 'name', pattern: '*.pdf', target: 'files', choice: { icon: 'lucide:b' } },
      { kind: 'name', pattern: '*.pdf', target: 'all', choice: { icon: 'lucide:c' } },
    ]);
    expect(added).toBe(1);
    expect(own.map((rule) => rule.choice.icon)).toEqual(['lucide:a', 'lucide:c']);
  });
});
