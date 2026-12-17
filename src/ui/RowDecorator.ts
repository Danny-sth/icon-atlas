import { choiceKey, type IconCatalog } from '../icons/IconCatalog';
import type { IconChoice } from '../icons/types';

const ICON_SELECTOR = '.icon-atlas-icon';
/** Marks an element of the app that holds our icon in place of its own. */
const HOST_CLASS = 'icon-atlas-host';

/** True for an element of any window: a popout window has classes of its own, so `instanceof` would miss its nodes. */
function isElement(node: Node): node is HTMLElement {
  return node.nodeType === Node.ELEMENT_NODE;
}

/** One kind of row that can carry an icon: a line of the file explorer, of the tags list, and so on. */
export interface RowKind {
  /** Matches the rows. A row must not contain another row. */
  selector: string;
  /** Attributes whose change means a row, or the rows inside the changed element, now stand for something else. */
  attributes?: string[];
  /** What the row should show. */
  resolve(row: HTMLElement): { choice: IconChoice; isFolder: boolean } | null;
  /**
   * Where the icon goes. `before`: in front of this element. `inside`: in this element
   * of the app, in place of the icon the app keeps there.
   */
  place(row: HTMLElement): { before: Element } | { inside: Element } | null;
}

/**
 * Puts icons on the rows of a list the app draws.
 *
 * Such a list builds its rows lazily and re-uses them, so the decorator watches the
 * list's DOM and dresses each row as it appears or changes.
 */
export class RowDecorator {
  private readonly observer = new MutationObserver((records) => this.onMutations(records));
  private readonly containers = new Set<HTMLElement>();

  constructor(
    private readonly catalog: IconCatalog,
    private readonly kind: RowKind,
  ) {}

  /** Starts watching a list. Watching the same list twice is harmless. */
  watch(container: HTMLElement): void {
    if (this.containers.has(container)) return;
    this.containers.add(container);
    this.observer.observe(container, {
      childList: true,
      subtree: true,
      attributes: this.kind.attributes !== undefined,
      attributeFilter: this.kind.attributes,
    });
    this.decorateWithin(container);
  }

  /** Forgets lists that left the page. */
  prune(): void {
    for (const container of this.containers) {
      if (!container.isConnected) this.containers.delete(container);
    }
  }

  /** Redraws every row, after a choice or a setting changed. */
  refresh(): void {
    for (const container of this.containers) this.decorateWithin(container);
  }

  /** Stops watching and removes every icon. */
  detach(): void {
    this.observer.disconnect();
    for (const container of this.containers) {
      container.querySelectorAll<HTMLElement>(this.kind.selector).forEach((row) => this.undress(row));
    }
    this.containers.clear();
  }

  private onMutations(records: MutationRecord[]): void {
    const rows = new Set<HTMLElement>();
    for (const record of records) {
      if (!isElement(record.target)) continue;
      const row = record.target.closest<HTMLElement>(this.kind.selector);
      if (row) rows.add(row);
      else if (record.type === 'attributes') this.collect(record.target, rows);
      record.addedNodes.forEach((node) => {
        if (isElement(node)) this.collect(node, rows);
      });
    }
    for (const row of rows) this.decorate(row);
  }

  private collect(root: HTMLElement, into: Set<HTMLElement>): void {
    if (root.matches(this.kind.selector)) into.add(root);
    root.querySelectorAll<HTMLElement>(this.kind.selector).forEach((row) => into.add(row));
  }

  private decorateWithin(root: HTMLElement): void {
    root.querySelectorAll<HTMLElement>(this.kind.selector).forEach((row) => this.decorate(row));
  }

  private decorate(row: HTMLElement): void {
    const wanted = this.kind.resolve(row);
    const current = row.querySelector<HTMLElement>(ICON_SELECTOR);
    if (!wanted) {
      this.undress(row);
      return;
    }
    const key = choiceKey(wanted.choice);
    if (current?.dataset.key === key) return;

    const place = this.kind.place(row);
    const icon = place ? this.catalog.render(wanted.choice, wanted.isFolder) : null;
    this.undress(row);
    if (!place || !icon) return;
    icon.dataset.key = key;
    if ('inside' in place) {
      place.inside.classList.add(HOST_CLASS);
      place.inside.appendChild(icon);
    } else {
      place.before.parentElement?.insertBefore(icon, place.before);
    }
  }

  private undress(row: HTMLElement): void {
    row.querySelector(ICON_SELECTOR)?.remove();
    row.querySelector('.' + HOST_CLASS)?.classList.remove(HOST_CLASS);
  }
}
