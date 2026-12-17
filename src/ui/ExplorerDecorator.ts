import type { App } from 'obsidian';
import { choiceKey, type IconCatalog } from '../icons/IconCatalog';
import type { IconChoice } from '../icons/types';

const EXPLORER_VIEW = 'file-explorer';
const TITLE_SELECTOR = '.nav-file-title, .nav-folder-title';
const FOLDER_TITLE_CLASS = 'nav-folder-title';
const CONTENT_SELECTOR = '.nav-file-title-content, .nav-folder-title-content';
const ICON_SELECTOR = ':scope > .icon-atlas-icon';

/** True for an element of any window: a popout window has classes of its own, so `instanceof` would miss its nodes. */
function isElement(node: Node): node is HTMLElement {
  return node.nodeType === Node.ELEMENT_NODE;
}

export type IconResolver = (path: string, isFolder: boolean) => IconChoice | null;

/**
 * Puts icons in front of the names in the file explorer.
 *
 * The explorer builds its rows lazily and re-uses them, so the decorator watches the
 * explorer's DOM and dresses each row as it appears or changes its path. It reads
 * nothing but the documented `data-path` attribute of a row.
 */
export class ExplorerDecorator {
  private readonly observer = new MutationObserver((records) => this.onMutations(records));
  private readonly explorers = new Set<HTMLElement>();

  constructor(
    private readonly app: App,
    private readonly catalog: IconCatalog,
    private readonly resolve: IconResolver,
  ) {}

  /** Starts watching explorers that are open now. Call again when the layout changes. */
  attach(): void {
    for (const explorer of this.explorers) {
      if (!explorer.isConnected) this.explorers.delete(explorer);
    }
    for (const leaf of this.app.workspace.getLeavesOfType(EXPLORER_VIEW)) {
      const explorer = leaf.view.containerEl;
      if (this.explorers.has(explorer)) continue;
      this.explorers.add(explorer);
      this.observer.observe(explorer, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-path'] });
      this.decorateWithin(explorer);
    }
  }

  /** Redraws every visible row, after a choice or a setting changed. */
  refresh(): void {
    for (const explorer of this.explorers) this.decorateWithin(explorer);
  }

  /** Stops watching and removes every icon. */
  detach(): void {
    this.observer.disconnect();
    for (const explorer of this.explorers) {
      explorer.querySelectorAll('.icon-atlas-icon').forEach((icon) => icon.remove());
    }
    this.explorers.clear();
  }

  private onMutations(records: MutationRecord[]): void {
    for (const record of records) {
      if (record.type === 'attributes') {
        if (isElement(record.target)) this.decorate(record.target);
        continue;
      }
      record.addedNodes.forEach((node) => {
        if (!isElement(node)) return;
        if (node.matches(TITLE_SELECTOR)) this.decorate(node);
        this.decorateWithin(node);
      });
    }
  }

  private decorateWithin(root: HTMLElement): void {
    root.querySelectorAll<HTMLElement>(TITLE_SELECTOR).forEach((title) => this.decorate(title));
  }

  private decorate(title: HTMLElement): void {
    const path = title.dataset.path;
    if (path === undefined || !title.matches(TITLE_SELECTOR)) return;
    const isFolder = title.classList.contains(FOLDER_TITLE_CLASS);
    const choice = this.resolve(path, isFolder);
    const current = title.querySelector<HTMLElement>(ICON_SELECTOR);

    if (!choice) {
      current?.remove();
      return;
    }
    const key = choiceKey(choice);
    if (current?.dataset.key === key) return;
    current?.remove();

    const icon = this.catalog.render(choice, isFolder);
    if (!icon) return;
    icon.dataset.key = key;
    title.insertBefore(icon, title.querySelector(CONTENT_SELECTOR));
  }
}
