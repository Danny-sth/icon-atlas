import type { IconChoice } from './types';

/** What a rule looks at: the folder an item is in, its name, a tag of a note, a property of a note. */
export type RuleKind = 'folder' | 'name' | 'tag' | 'property';
export type RuleTarget = 'all' | 'files' | 'folders';

/** "Everything that matches gets this icon." Rules are tried in order; the first match wins. */
export interface IconRule {
  kind: RuleKind;
  /**
   * folder: a folder path; name: a name with `*` and `?` wildcards, or a `/regular expression/`;
   * tag: a tag, nested tags included; property: `key` or `key=value`.
   */
  pattern: string;
  /** Whether a folder or name rule covers files, folders or both. Tag and property rules cover notes. */
  target: RuleTarget;
  choice: IconChoice;
}

/** A file or a folder as a rule sees it. */
export interface RuleSubject {
  path: string;
  isFolder: boolean;
  /** Tags of a note, without `#`. */
  tags: readonly string[];
  /** Properties of a note. */
  properties: Readonly<Record<string, unknown>>;
}

const NOTE_EXTENSION = '.md';
const REGEX_PATTERN = /^\/(.+)\/([imsu]*)$/;

function trimSlashes(path: string): string {
  return path.replace(/^\/+|\/+$/g, '');
}

function baseName(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1);
}

function nameMatcher(pattern: string): RegExp | null {
  const regex = REGEX_PATTERN.exec(pattern);
  try {
    if (regex) return new RegExp(regex[1], regex[2]);
    const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
    return new RegExp(`^${escaped}$`, 'i');
  } catch {
    // A regular expression that does not compile matches nothing.
    return null;
  }
}

function matchesName(pattern: string, path: string, isFolder: boolean): boolean {
  const matcher = nameMatcher(pattern.trim());
  if (!matcher) return false;
  const name = baseName(path);
  if (matcher.test(name)) return true;
  // A note is known by its title, so a pattern may leave ".md" out.
  return !isFolder && name.endsWith(NOTE_EXTENSION) && matcher.test(name.slice(0, -NOTE_EXTENSION.length));
}

function matchesTag(pattern: string, tags: readonly string[]): boolean {
  const wanted = pattern.trim().replace(/^#/, '').toLowerCase();
  if (wanted === '') return false;
  return tags.some((tag) => {
    const own = tag.toLowerCase();
    return own === wanted || own.startsWith(wanted + '/');
  });
}

function sameText(value: unknown, wanted: string): boolean {
  if (Array.isArray(value)) return value.some((item) => sameText(item, wanted));
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).trim().toLowerCase() === wanted;
  }
  return false;
}

function isSet(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false;
  return !Array.isArray(value) || value.length > 0;
}

function matchesProperty(pattern: string, properties: Readonly<Record<string, unknown>>): boolean {
  const equals = pattern.indexOf('=');
  const key = (equals === -1 ? pattern : pattern.slice(0, equals)).trim();
  if (key === '' || !Object.prototype.hasOwnProperty.call(properties, key)) return false;
  const value = properties[key];
  return equals === -1 ? isSet(value) : sameText(value, pattern.slice(equals + 1).trim().toLowerCase());
}

export function matchesRule(rule: IconRule, subject: RuleSubject): boolean {
  switch (rule.kind) {
    case 'folder': {
      if (!coversKind(rule.target, subject.isFolder)) return false;
      const folder = trimSlashes(rule.pattern.trim());
      // An empty pattern is the vault itself: everything is inside it.
      return folder === '' || subject.path.startsWith(folder + '/');
    }
    case 'name':
      return coversKind(rule.target, subject.isFolder) && matchesName(rule.pattern, subject.path, subject.isFolder);
    case 'tag':
      return !subject.isFolder && matchesTag(rule.pattern, subject.tags);
    case 'property':
      return !subject.isFolder && matchesProperty(rule.pattern, subject.properties);
  }
}

function coversKind(target: RuleTarget, isFolder: boolean): boolean {
  return target === 'all' || (target === 'folders') === isFolder;
}

/** The choice of the first rule that matches and whose choice is accepted, or null. */
export function firstMatch(
  rules: readonly IconRule[],
  subject: RuleSubject,
  accept: (choice: IconChoice) => boolean = () => true,
): IconChoice | null {
  for (const rule of rules) {
    if (accept(rule.choice) && matchesRule(rule, subject)) return rule.choice;
  }
  return null;
}

/** Whether any rule needs the tags or properties of a note, which cost a lookup to get. */
export function needsNoteFacts(rules: readonly IconRule[]): boolean {
  return rules.some((rule) => rule.kind === 'tag' || rule.kind === 'property');
}

/** Keeps folder rules pointing at a folder that was renamed or moved. Returns whether any rule changed. */
export function renameInRules(rules: IconRule[], from: string, to: string): boolean {
  let changed = false;
  for (const rule of rules) {
    if (rule.kind !== 'folder') continue;
    const folder = trimSlashes(rule.pattern.trim());
    if (folder === from || folder.startsWith(from + '/')) {
      rule.pattern = to + folder.slice(from.length);
      changed = true;
    }
  }
  return changed;
}

/** Appends the rules that are not there yet: same kind, pattern and target. Returns how many were added. */
export function addMissingRules(into: IconRule[], from: readonly IconRule[]): number {
  let added = 0;
  for (const rule of from) {
    if (into.some((own) => own.kind === rule.kind && own.pattern === rule.pattern && own.target === rule.target)) continue;
    into.push(rule);
    added++;
  }
  return added;
}

const TARGET_WORDS: Record<RuleTarget, string> = { all: 'Everything', files: 'Files', folders: 'Folders' };

/** A rule in words, for the list in the settings. */
export function describeRule(rule: IconRule): string {
  const pattern = rule.pattern.trim();
  switch (rule.kind) {
    case 'folder':
      return `${TARGET_WORDS[rule.target]} in ${trimSlashes(pattern) === '' ? 'the vault' : `“${trimSlashes(pattern)}”`}`;
    case 'name':
      return `${TARGET_WORDS[rule.target]} named “${pattern}”`;
    case 'tag':
      return `Notes tagged #${pattern.replace(/^#/, '')}`;
    case 'property':
      return `Notes with property “${pattern}”`;
  }
}
