import { sanitizeHTMLToDom, TFile, Vault, type App } from 'obsidian';
import { customIconName, isVector, viewBoxOfSize } from './custom';

/**
 * The user's own icons: the images of one vault folder. A drawing (SVG) is put on the
 * page as a drawing, so it follows the text color; a picture is shown as a picture.
 */
export class CustomIcons {
  private folder = '';
  private readonly files = new Map<string, TFile>();
  /** Drawings, cleaned and ready to be copied onto the page. */
  private readonly drawings = new Map<string, SVGElement>();

  constructor(private readonly app: App) {}

  /** Reads the folder anew. */
  async load(folder: string): Promise<void> {
    this.folder = folder;
    this.files.clear();
    this.drawings.clear();
    const root = folder === '' ? null : this.app.vault.getFolderByPath(folder);
    if (!root) return;

    const found: TFile[] = [];
    Vault.recurseChildren(root, (file) => {
      if (file instanceof TFile && customIconName(file.path, folder) !== null) found.push(file);
    });
    await Promise.all(
      found.map(async (file) => {
        const name = file.path.slice(folder.length + 1);
        if (isVector(file.path)) {
          const drawing = this.clean(await this.app.vault.cachedRead(file));
          // A file that holds no drawing is not offered.
          if (!drawing) return;
          this.drawings.set(name, drawing);
        }
        this.files.set(name, file);
      }),
    );
  }

  /** Whether a change to this path changes the set of icons. */
  covers(path: string): boolean {
    return this.folder !== '' && (path === this.folder || path.startsWith(this.folder + '/'));
  }

  names(): string[] {
    return [...this.files.keys()].sort();
  }

  has(name: string): boolean {
    return this.files.has(name);
  }

  /** A drawing takes the text color and can be tinted; a picture cannot. */
  isPicture(name: string): boolean {
    return this.files.has(name) && !this.drawings.has(name);
  }

  draw(name: string): Element | null {
    const drawing = this.drawings.get(name);
    if (drawing) return drawing.cloneNode(true) as Element;
    const file = this.files.get(name);
    return file ? createEl('img', { attr: { src: this.app.vault.getResourcePath(file), alt: '' } }) : null;
  }

  /** Strips a drawing of anything that could run and of its fixed size, so it scales with the text. */
  private clean(source: string): SVGElement | null {
    const svg = sanitizeHTMLToDom(source).querySelector('svg');
    if (!svg) return null;
    if (!svg.hasAttribute('viewBox')) {
      const viewBox = viewBoxOfSize(svg.getAttribute('width'), svg.getAttribute('height'));
      if (viewBox) svg.setAttribute('viewBox', viewBox);
    }
    for (const attribute of ['width', 'height', 'class', 'style', 'id']) svg.removeAttribute(attribute);
    return svg;
  }
}
