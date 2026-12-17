import type { IconChoice } from './types';

/**
 * The icons the user picked, keyed by vault path. It follows renames and deletions,
 * so a choice stays with its file or folder.
 */
export class IconStore {
  constructor(private readonly choices: Record<string, IconChoice>) {}

  get(path: string): IconChoice | undefined {
    return Object.prototype.hasOwnProperty.call(this.choices, path) ? this.choices[path] : undefined;
  }

  set(path: string, choice: IconChoice): void {
    this.choices[path] = choice;
  }

  /** Returns whether anything was removed. */
  remove(path: string): boolean {
    if (this.get(path) === undefined) return false;
    delete this.choices[path];
    return true;
  }

  /** Moves the choice of `from`, and of everything inside it, to `to`. Returns whether anything moved. */
  rename(from: string, to: string): boolean {
    const moved = this.under(from);
    for (const path of moved) {
      const choice = this.choices[path];
      delete this.choices[path];
      this.choices[to + path.slice(from.length)] = choice;
    }
    return moved.length > 0;
  }

  /** Forgets `path` and everything inside it. Returns whether anything was forgotten. */
  delete(path: string): boolean {
    const gone = this.under(path);
    for (const key of gone) delete this.choices[key];
    return gone.length > 0;
  }

  private under(path: string): string[] {
    const prefix = path + '/';
    return Object.keys(this.choices).filter((key) => key === path || key.startsWith(prefix));
  }
}
