import { getIcon, getIconIds } from 'obsidian';
import { cssColor } from './color';
import { CUSTOM_PACK } from './custom';
import type { CustomIcons } from './CustomIcons';
import { splitIconId, type IconLibrary } from './IconLibrary';
import type { IconChoice, PackInfo } from './types';
import { EMOJI_PACK } from './value';

const LUCIDE = 'lucide';
/** The app registers its built-in Lucide icons under this prefix. */
const LUCIDE_APP_PREFIX = 'lucide-';
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/**
 * Every icon the plugin can draw: the bundled packs, the Lucide set that ships with the
 * app, the user's own images, and any emoji.
 */
export class IconCatalog {
  private lucideNames: string[] | null = null;
  private lucideSet: Set<string> | null = null;

  constructor(
    private readonly library: IconLibrary,
    private readonly custom: CustomIcons,
  ) {}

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
    const packs = [lucide, ...this.library.packs];
    const own = this.custom.names().length;
    if (own > 0) {
      packs.unshift({ id: CUSTOM_PACK, name: 'My icons', colored: false, count: own, author: 'you', license: 'Your own', url: '' });
    }
    return packs;
  }

  namesOf(packId: string): readonly string[] {
    if (packId === CUSTOM_PACK) return this.custom.names();
    if (packId !== LUCIDE) return this.library.namesOf(packId);
    this.lucideNames ??= getIconIds()
      .filter((id) => id.startsWith(LUCIDE_APP_PREFIX))
      .map((id) => id.slice(LUCIDE_APP_PREFIX.length))
      .sort();
    return this.lucideNames;
  }

  /** Whether `draw` has something to show for the id. */
  has(id: string): boolean {
    const parts = splitIconId(id);
    if (!parts) return false;
    if (parts.pack === EMOJI_PACK) return true;
    if (parts.pack === LUCIDE) return (this.lucideSet ??= new Set(this.namesOf(LUCIDE))).has(parts.name);
    if (parts.pack === CUSTOM_PACK) return this.custom.has(parts.name);
    return this.library.has(id);
  }

  /** A colored icon carries its own palette and is not tinted. */
  isColored(id: string): boolean {
    const parts = splitIconId(id);
    if (!parts) return false;
    if (parts.pack === EMOJI_PACK) return true;
    if (parts.pack === CUSTOM_PACK) return this.custom.isPicture(parts.name);
    return this.library.pack(parts.pack)?.colored === true;
  }

  /** A fresh element that shows the icon, or null when no pack has it. */
  draw(id: string): Element | null {
    const parts = splitIconId(id);
    if (!parts) return null;
    if (parts.pack === LUCIDE) return getIcon(LUCIDE_APP_PREFIX + parts.name);
    if (parts.pack === CUSTOM_PACK) return this.custom.draw(parts.name);
    if (parts.pack === EMOJI_PACK) return createSpan({ cls: 'icon-atlas-emoji', text: parts.name });

    const markup = this.library.markup(id);
    if (!markup) return null;
    const source = `<svg xmlns="${SVG_NAMESPACE}" viewBox="${markup.viewBox}">${markup.body}</svg>`;
    const parsed = new DOMParser().parseFromString(source, 'image/svg+xml').documentElement;
    // A body that is not well-formed XML parses into an error document, not into an <svg>.
    return parsed.localName === 'svg' ? parsed : null;
  }

  /**
   * The element that shows a choice next to a name. A folder icon that has an
   * "expanded" twin gets both drawings; the style sheet shows the one that matches
   * the folder's state.
   */
  render(choice: IconChoice, isFolder: boolean): HTMLElement | null {
    const drawing = this.draw(choice.icon);
    if (!drawing) return null;
    const holder = createSpan({ cls: 'icon-atlas-icon' });
    holder.appendChild(drawing);

    const open = isFolder ? this.library.openVariant(choice.icon) : null;
    const openDrawing = open === null ? null : this.draw(open);
    if (openDrawing) {
      drawing.classList.add('icon-atlas-closed');
      openDrawing.classList.add('icon-atlas-open');
      holder.appendChild(openDrawing);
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
