import { MarkdownView, type App } from 'obsidian';
import { choiceKey, type IconCatalog } from '../icons/IconCatalog';
import type { IconChoice } from '../icons/types';

const TITLE_SELECTOR = '.inline-title';
const ICON_CLASS = 'icon-atlas-title';

/** Shows the icon of a note above its title, in the editor and in the reading view. */
export class TitleDecorator {
  constructor(
    private readonly app: App,
    private readonly catalog: IconCatalog,
    private readonly resolve: (path: string) => IconChoice | null,
  ) {}

  refresh(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (!(leaf.view instanceof MarkdownView)) return;
      const path = leaf.view.file?.path;
      const choice = path === undefined ? null : this.resolve(path);
      // The editor and the reading view each keep a title of their own.
      leaf.view.containerEl.querySelectorAll<HTMLElement>(TITLE_SELECTOR).forEach((title) => this.decorate(title, choice));
    });
  }

  detach(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      leaf.view.containerEl.querySelectorAll('.' + ICON_CLASS).forEach((icon) => icon.remove());
    });
  }

  private decorate(title: HTMLElement, choice: IconChoice | null): void {
    const previous = title.previousElementSibling;
    const current = previous?.classList.contains(ICON_CLASS) ? (previous as HTMLElement) : null;
    const key = choice ? choiceKey(choice) : null;
    if ((current?.dataset.key ?? null) === key) return;
    current?.remove();

    const icon = choice ? this.catalog.render(choice, false) : null;
    if (!icon || key === null) return;
    icon.addClass(ICON_CLASS);
    icon.dataset.key = key;
    title.parentElement?.insertBefore(icon, title);
  }
}
