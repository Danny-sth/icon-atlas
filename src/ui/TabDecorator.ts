import { setIcon, type App, type WorkspaceLeaf } from 'obsidian';
import { choiceKey, type IconCatalog } from '../icons/IconCatalog';
import type { IconChoice } from '../icons/types';

/** The tab header's icon slot. The public typings do not list it. */
interface LeafWithTabIcon extends WorkspaceLeaf {
  tabHeaderInnerIconEl?: HTMLElement;
}

const MARK = 'iconAtlas';
/** Lets the style sheet show the slot, which the app hides for notes. */
const SLOT_CLASS = 'icon-atlas-tab';

/** Shows the icon of a file in the header of the tab that holds it. */
export class TabDecorator {
  /** The app redraws a tab header on its own schedule and without an event; a slot that lost our icon gets it back. */
  private readonly slotWatcher = new MutationObserver(() => this.refresh());

  constructor(
    private readonly app: App,
    private readonly catalog: IconCatalog,
    private readonly resolve: (path: string) => IconChoice | null,
  ) {}

  refresh(): void {
    this.app.workspace.iterateAllLeaves((leaf) => this.decorate(leaf));
  }

  /** Gives every tab its own icon back. */
  detach(): void {
    this.slotWatcher.disconnect();
    this.app.workspace.iterateAllLeaves((leaf) => {
      const slot = (leaf as LeafWithTabIcon).tabHeaderInnerIconEl;
      if (slot) this.restore(slot, leaf);
    });
  }

  private decorate(leaf: WorkspaceLeaf): void {
    const slot = (leaf as LeafWithTabIcon).tabHeaderInnerIconEl;
    if (!slot) return;

    // A tab that has not been opened yet has no view of its file, only this state.
    const path: unknown = leaf.getViewState().state?.file;
    const choice = typeof path === 'string' && !this.isSidebarPane(leaf) ? this.resolve(path) : null;
    if (!choice) {
      this.restore(slot, leaf);
      return;
    }
    const key = choiceKey(choice);
    if (slot.dataset[MARK] === key && slot.querySelector('.icon-atlas-icon')) return;

    const icon = this.catalog.render(choice, false);
    if (!icon) {
      this.restore(slot, leaf);
      return;
    }
    slot.empty();
    slot.appendChild(icon);
    slot.dataset[MARK] = key;
    slot.addClass(SLOT_CLASS);
    this.slotWatcher.observe(slot, { childList: true });
  }

  /** Backlinks, outline and the like follow a file too, but their icon says what the pane is. */
  private isSidebarPane(leaf: WorkspaceLeaf): boolean {
    const root = leaf.getRoot();
    return root === this.app.workspace.leftSplit || root === this.app.workspace.rightSplit;
  }

  private restore(slot: HTMLElement, leaf: WorkspaceLeaf): void {
    if (slot.dataset[MARK] === undefined) return;
    delete slot.dataset[MARK];
    slot.removeClass(SLOT_CLASS);
    setIcon(slot, leaf.view.getIcon());
  }
}
