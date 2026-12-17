import { ColorComponent, DropdownComponent, Modal, SearchComponent, type App } from 'obsidian';
import { THEME_COLORS, cssColor } from '../icons/color';
import type { IconCatalog } from '../icons/IconCatalog';
import { iconId } from '../icons/IconLibrary';
import { searchIcons, type SearchEntry } from '../icons/search';
import type { IconChoice } from '../icons/types';

const ALL_PACKS = '';
/** How many icons are drawn at once; the next batch is drawn when the grid is scrolled to its end. */
const BATCH = 240;
const DEFAULT_CUSTOM_COLOR = '#7c3aed';

export interface IconPickerOptions {
  /** What the icon is for, shown in the title. */
  target: string;
  /** The present choice, when there is one: its color is preselected. */
  current: IconChoice | undefined;
  /** Whether the present choice can be removed here. */
  removable: boolean;
  recent: readonly string[];
  disabledPacks: readonly string[];
  /** Called with the picked icon, or with null when the user removes the present one. */
  onPick: (choice: IconChoice | null) => void;
}

/** The window where an icon and its color are picked. */
export class IconPickerModal extends Modal {
  private readonly packs;
  private readonly entriesByPack = new Map<string, SearchEntry[]>();
  private query = '';
  private pack = ALL_PACKS;
  private color: string | undefined;

  private results: SearchEntry[] = [];
  private drawn = 0;
  private grid!: HTMLElement;
  private sentinel!: HTMLElement;
  private status!: HTMLElement;
  private swatches!: HTMLElement;
  private scrollWatcher: IntersectionObserver | null = null;

  constructor(
    app: App,
    private readonly catalog: IconCatalog,
    private readonly options: IconPickerOptions,
  ) {
    super(app);
    this.packs = catalog.packs().filter((pack) => !options.disabledPacks.includes(pack.id));
    this.color = options.current?.color;
  }

  onOpen(): void {
    this.modalEl.addClass('icon-atlas-picker');
    this.setTitle(`Icon for ${this.options.target}`);
    const { contentEl } = this;

    const controls = contentEl.createDiv({ cls: 'icon-atlas-controls' });
    const search = new SearchComponent(controls)
      .setPlaceholder('Search icons')
      .onChange((value) => {
        this.query = value;
        this.search();
      });
    new DropdownComponent(controls)
      .addOption(ALL_PACKS, 'All packs')
      .addOptions(Object.fromEntries(this.packs.map((pack) => [pack.id, pack.name])))
      .onChange((value) => {
        this.pack = value;
        this.search();
      });

    this.swatches = contentEl.createDiv({ cls: 'icon-atlas-swatches' });
    this.renderSwatches();

    this.grid = contentEl.createDiv({ cls: 'icon-atlas-grid' });
    this.sentinel = this.grid.createDiv({ cls: 'icon-atlas-sentinel' });
    this.scrollWatcher = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) this.drawBatch();
      },
      { root: this.grid },
    );
    this.scrollWatcher.observe(this.sentinel);
    this.grid.addEventListener('click', (event) => {
      const target = event.target as Node | null;
      const cell = target?.nodeType === Node.ELEMENT_NODE ? (target as Element).closest<HTMLElement>('.icon-atlas-cell') : null;
      const icon = cell?.dataset.icon;
      if (icon !== undefined) this.pick(icon);
    });

    const footer = contentEl.createDiv({ cls: 'icon-atlas-footer' });
    this.status = footer.createSpan({ cls: 'icon-atlas-status' });
    if (this.options.current && this.options.removable) {
      footer.createEl('button', { text: 'Remove icon', cls: 'mod-warning' }).addEventListener('click', () => {
        this.options.onPick(null);
        this.close();
      });
    }

    search.inputEl.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.isComposing && this.results.length > 0) this.pick(this.results[0].id);
    });
    this.applyColor();
    this.search();
    search.inputEl.focus();
  }

  onClose(): void {
    this.scrollWatcher?.disconnect();
    this.contentEl.empty();
  }

  private pick(icon: string): void {
    const choice: IconChoice = { icon };
    if (this.color !== undefined && !this.catalog.isColored(icon)) choice.color = this.color;
    this.options.onPick(choice);
    this.close();
  }

  private entriesOf(packId: string): SearchEntry[] {
    let entries = this.entriesByPack.get(packId);
    if (!entries) {
      entries = this.catalog.namesOf(packId).map((name) => ({ id: iconId(packId, name), name }));
      this.entriesByPack.set(packId, entries);
    }
    return entries;
  }

  private search(): void {
    const packIds = this.pack === ALL_PACKS ? this.packs.map((pack) => pack.id) : [this.pack];
    const found = searchIcons(packIds.flatMap((id) => this.entriesOf(id)), this.query);

    // With nothing typed, the icons used last come first.
    const showRecent = this.query.trim() === '' && this.pack === ALL_PACKS;
    const recent = showRecent ? this.recentEntries() : [];
    this.results = [...recent, ...found];

    this.grid.querySelectorAll('.icon-atlas-cell').forEach((cell) => cell.remove());
    this.grid.scrollTop = 0;
    this.drawn = 0;
    this.status.setText(found.length === 0 ? 'No icons found' : `${found.length.toLocaleString()} icons`);
    this.drawBatch();
  }

  private recentEntries(): SearchEntry[] {
    const entries: SearchEntry[] = [];
    for (const id of this.options.recent) {
      const pack = this.packs.find((candidate) => id.startsWith(candidate.id + ':'));
      if (pack) entries.push({ id, name: id.slice(pack.id.length + 1) });
    }
    return entries;
  }

  private drawBatch(): void {
    const end = Math.min(this.drawn + BATCH, this.results.length);
    for (; this.drawn < end; this.drawn++) {
      const entry = this.results[this.drawn];
      const drawing = this.catalog.draw(entry.id);
      if (!drawing) continue;
      const cell = createEl('button', { cls: 'icon-atlas-cell', attr: { 'aria-label': entry.name } });
      cell.dataset.icon = entry.id;
      if (this.catalog.isColored(entry.id)) cell.addClass('is-colored');
      cell.appendChild(drawing);
      this.grid.insertBefore(cell, this.sentinel);
    }
  }

  private renderSwatches(): void {
    this.swatches.empty();
    const add = (color: string | undefined, label: string): void => {
      const swatch = this.swatches.createEl('button', { cls: 'icon-atlas-swatch', attr: { 'aria-label': label } });
      const value = cssColor(color);
      if (value === null) swatch.addClass('is-default');
      else swatch.setCssProps({ '--icon-atlas-swatch': value });
      if (color === this.color) swatch.addClass('is-active');
      swatch.addEventListener('click', () => this.setColor(color));
    };
    add(undefined, 'Theme color');
    for (const color of THEME_COLORS) add(color, color[0].toUpperCase() + color.slice(1));

    const isCustom = this.color !== undefined && !(THEME_COLORS as readonly string[]).includes(this.color);
    const custom = this.swatches.createSpan({ cls: 'icon-atlas-custom', attr: { 'aria-label': 'Custom color' } });
    custom.toggleClass('is-active', isCustom);
    new ColorComponent(custom)
      .setValue(isCustom && cssColor(this.color) !== null ? (this.color as string) : DEFAULT_CUSTOM_COLOR)
      .onChange((value) => this.setColor(value));
  }

  private setColor(color: string | undefined): void {
    this.color = color;
    this.renderSwatches();
    this.applyColor();
  }

  /** Tints the whole grid at once: the cells inherit the color from it. */
  private applyColor(): void {
    const value = cssColor(this.color);
    this.grid.toggleClass('is-tinted', value !== null);
    this.grid.setCssProps({ '--icon-atlas-color': value ?? 'inherit' });
  }
}
