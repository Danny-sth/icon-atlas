import { getIcon, getIconIds } from 'obsidian';
import { cssColor } from './color';
import { splitIconId, type IconLibrary } from './IconLibrary';
import type { IconChoice, PackInfo } from './types';

const LUCIDE = 'lucide';
/** The app registers its built-in Lucide icons under this prefix. */
const LUCIDE_APP_PREFIX = 'lucide-';
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/**
 * Every icon the plugin can draw: the bundled packs plus the Lucide set that ships
 * with the app, which costs nothing to offer.
 */
export class IconCatalog {
  private lucideNames: string[] | null = null;

  constructor(private readonly library: IconLibrary) {}

  packs(): PackInfo[] {
    const lucide: PackInfo = {
      id: LUCIDE,
      name: 'Lucide',
      colored: false,
      count: this.namesOf(LUCIDE).length,
      author: 'Lucide Contributors',
      license: 'ISC',
      url: 'https://lucide.dev',
    };
    return [lucide, ...this.library.packs];
  }

  namesOf(packId: string): readonly string[] {
    if (packId !== LUCIDE) return this.library.namesOf(packId);
    this.lucideNames ??= getIconIds()
      .filter((id) => id.startsWith(LUCIDE_APP_PREFIX))
      .map((id) => id.slice(LUCIDE_APP_PREFIX.length))
      .sort();
    return this.lucideNames;
  }

  isColored(id: string): boolean {
    const parts = splitIconId(id);
    return parts !== null && this.library.pack(parts.pack)?.colored === true;
  }

  /** A fresh `<svg>` for the icon, or null when no pack has it. */
  svg(id: string): SVGSVGElement | null {
    const parts = splitIconId(id);
    if (!parts) return null;
    if (parts.pack === LUCIDE) return getIcon(LUCIDE_APP_PREFIX + parts.name);

    const markup = this.library.markup(id);
    if (!markup) return null;
    const source = `<svg xmlns="${SVG_NAMESPACE}" viewBox="${markup.viewBox}">${markup.body}</svg>`;
    const parsed = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    // A body that is not well-formed XML parses into an error document, not into an <svg>.
    return parsed.localName === 'svg' ? (parsed as Element as SVGSVGElement) : null;
  }

  /**
   * The element that shows a choice next to a name. A folder icon that has an
   * "expanded" twin gets both drawings; the style sheet shows the one that matches
   * the folder's state.
   */
  render(choice: IconChoice, isFolder: boolean): HTMLElement | null {
    const svg = this.svg(choice.icon);
    if (!svg) return null;
    const holder = createSpan({ cls: 'icon-atlas-icon' });
    holder.appendChild(svg);

    const open = isFolder ? this.library.openVariant(choice.icon) : null;
    const openSvg = open === null ? null : this.svg(open);
    if (openSvg) {
      svg.classList.add('icon-atlas-closed');
      openSvg.classList.add('icon-atlas-open');
      holder.appendChild(openSvg);
    }

    const color = this.isColored(choice.icon) ? null : cssColor(choice.color);
    if (color !== null) {
      holder.classList.add('is-tinted');
      holder.setCssProps({ '--icon-atlas-color': color });
    }
    return holder;
  }

}

/** Identifies what `render` would draw, so an unchanged icon is not drawn again. */
export function choiceKey(choice: IconChoice): string {
  return `${choice.icon}|${choice.color ?? ''}`;
}
