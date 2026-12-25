import { debounce, getAllTags, MarkdownView, Menu, normalizePath, Plugin, TFile, TFolder, type TAbstractFile } from 'obsidian';
import { AUTO_EXTENSIONS, AUTO_FILE_NAMES, AUTO_FOLDERS, AUTO_PACK } from './generated/auto';
import { PACK_DATA, PACK_INFO, PACK_NAMES } from './generated/packs';
import { removeCommand, searchCommand, setCommand, type CliHost } from './cli';
import { autoFileIcon, autoFolderIcon, type AutoTables } from './icons/auto';
import { CustomIcons } from './icons/CustomIcons';
import { IconCatalog } from './icons/IconCatalog';
import { IconLibrary } from './icons/IconLibrary';
import { IconStore } from './icons/IconStore';
import { resolveIcon, type IconSources } from './icons/resolve';
import { addMissingRules, needsNoteFacts, renameInRules } from './icons/rules';
import { tagChoice, tagKey } from './icons/tags';
import type { IconChoice } from './icons/types';
import { formatIconValue, parseChoice } from './icons/value';
import { convertIconic, ICONIC_ID } from './import/iconic';
import { convertIconize } from './import/iconize';
import { nameLookup, type Imported } from './import/shared';
import { addMissing, rememberRecent, withDefaults, type IconAtlasData } from './settings';
import { IconAtlasSettingTab } from './settingsTab';
import { bookmarkTargets, type BookmarkItem, type BookmarkTarget } from './ui/bookmarks';
import { IconPickerModal } from './ui/IconPickerModal';
import { KeySuggestModal } from './ui/KeySuggestModal';
import { clearRenderedLinks, linkExtension, linkPostProcessor, refreshRenderedLinks, type LinkSources } from './ui/links';
import { BrandNotice, type NoticeBrand } from './ui/notice';
import { RowDecorator } from './ui/RowDecorator';
import { bookmarkRows, explorerRows, notePropertyRows, propertyListRows, tagRows, type RowSources } from './ui/rows';
import { TabDecorator } from './ui/TabDecorator';
import { TitleDecorator } from './ui/TitleDecorator';

const AUTO_TABLES: AutoTables = {
  pack: AUTO_PACK,
  folders: AUTO_FOLDERS,
  fileNames: AUTO_FILE_NAMES,
  extensions: AUTO_EXTENSIONS,
};

const BRAND: NoticeBrand = { name: 'Icon Atlas', id: 'icon-atlas', icon: 'lucide-smile-plus' };
const NOTE_EXTENSION = 'md';
const COLOR_SUFFIX = '-color';
/** Put before the name of the icon property, it names the icon of the folder the note is in. */
const FOLDER_PREFIX = 'folder-';
/** The views whose rows carry icons, by the name the app gives each view. */
const VIEW = { explorer: 'file-explorer', tags: 'tag', properties: 'all-properties', bookmarks: 'bookmarks' } as const;
const NOTE_PROPERTIES_SELECTOR = '.metadata-container';
const TAG_ROW_SELECTOR = '.tag-pane-tag';
/** How long a burst of changes to notes or to the icons folder is left to settle before the icons are redrawn. */
const SETTLE_MS = 150;

/** The part of the app that holds the Bookmarks core plugin. The public typings do not list it. */
interface AppWithBookmarks {
  internalPlugins?: { getPluginById?(id: string): { instance?: { items?: BookmarkItem[] } } | null };
}

export default class IconAtlasPlugin extends Plugin {
  data!: IconAtlasData;
  catalog!: IconCatalog;
  private store!: IconStore;
  private custom!: CustomIcons;
  private rows!: Record<keyof typeof VIEW | 'noteProperties', RowDecorator>;
  private tabs!: TabDecorator;
  private titles!: TitleDecorator;
  private settingTab!: IconAtlasSettingTab;
  private linkSources!: LinkSources;
  /** Grows with every change that can alter an icon; link decorations compare it to know they are stale. */
  private revision = 0;
  private bookmarks: Map<string, BookmarkTarget> | null = null;
  /** The icons that notes name for their folders, looked up once per refresh. */
  private readonly folderIcons = new Map<string, IconChoice | null>();
  private readonly tagViews = new WeakSet<HTMLElement>();

  /** The sources of an icon that do not change with the settings. */
  private readonly lookups: Omit<IconSources, 'rules' | 'inherit'> = {
    ofNote: (path) => this.noteIcon(path),
    picked: (path) => this.store.get(path),
    ofFolder: (path) => this.folderIcon(path),
    subject: (path, isFolder) => {
      const cache = !isFolder && needsNoteFacts(this.data.rules) ? this.app.metadataCache.getCache(path) : null;
      return {
        path,
        isFolder,
        tags: cache ? (getAllTags(cache) ?? []).map(tagKey) : [],
        properties: (cache?.frontmatter ?? {}),
      };
    },
    automatic: (path, isFolder) => {
      if (isFolder) return this.data.autoFolders ? autoFolderIcon(AUTO_TABLES, path) : null;
      return this.data.autoFiles ? autoFileIcon(AUTO_TABLES, path) : null;
    },
    exists: (icon) => this.catalog.has(icon),
  };

  async onload(): Promise<void> {
    await this.loadStored();
    this.custom = new CustomIcons(this.app);
    this.catalog = new IconCatalog(new IconLibrary(PACK_INFO, PACK_DATA, PACK_NAMES), this.custom);

    const rowSources: RowSources = {
      ofPath: (path, isFolder) => this.iconFor(path, isFolder),
      ofTag: (tag) => tagChoice(this.data.tags, tag),
      ofProperty: (name) => (Object.prototype.hasOwnProperty.call(this.data.properties, name) ? this.data.properties[name] : null),
      ofBookmark: (place) => this.bookmarkTargets().get(place) ?? null,
    };
    this.rows = {
      explorer: new RowDecorator(this.catalog, explorerRows(rowSources)),
      tags: new RowDecorator(this.catalog, tagRows(rowSources)),
      properties: new RowDecorator(this.catalog, propertyListRows(rowSources)),
      bookmarks: new RowDecorator(this.catalog, bookmarkRows(rowSources)),
      noteProperties: new RowDecorator(this.catalog, notePropertyRows(rowSources)),
    };
    this.tabs = new TabDecorator(this.app, this.catalog, (path) => (this.data.showInTabs ? this.iconFor(path, false) : null));
    this.titles = new TitleDecorator(this.app, this.catalog, (path) => (this.data.showInTitle ? this.iconFor(path, false) : null));

    this.linkSources = {
      enabled: () => this.data.showInLinks,
      ofLink: (linkpath, sourcePath) => {
        const file = this.app.metadataCache.getFirstLinkpathDest(linkpath, sourcePath);
        return file ? this.iconFor(file.path, false) : null;
      },
      revision: () => this.revision,
    };
    this.registerMarkdownPostProcessor(linkPostProcessor(this.catalog, this.linkSources));
    this.registerEditorExtension(linkExtension(this.catalog, this.linkSources));

    this.settingTab = new IconAtlasSettingTab(this.app, this);
    this.addSettingTab(this.settingTab);
    this.addCommands();
    this.addCliCommands();
    this.registerEvents();
    // Switched on in a running app, the plugin finds notes already rendered without it.
    const lateStart = this.app.workspace.layoutReady;
    this.app.workspace.onLayoutReady(async () => {
      this.onLayoutChange();
      await this.reloadCustomIcons();
      if (lateStart) this.rerenderReadingViews();
    });
  }

  onunload(): void {
    for (const decorator of Object.values(this.rows)) decorator.detach();
    this.tabs.detach();
    this.titles.detach();
    this.app.workspace.iterateAllLeaves((leaf) => clearRenderedLinks(leaf.view.containerEl));
  }

  /** Another device, or a sync tool, replaced data.json. */
  async onExternalSettingsChange(): Promise<void> {
    await this.loadStored();
    await this.reloadCustomIcons();
    // The settings tab keeps what it drew; it is told that the rules may have changed.
    this.settingTab.update();
  }

  async saveAndRefresh(): Promise<void> {
    await this.saveData(this.data);
    this.refresh();
  }

  /** Reads the icons folder anew and redraws. */
  async reloadCustomIcons(): Promise<void> {
    await this.custom.load(this.data.customFolder);
    this.refresh();
  }

  /** Opens the picker for something that is not a file: a rule, a tag, a property. */
  pickIcon(target: string, present: IconChoice | undefined, onPick: (choice: IconChoice) => void): void {
    this.openPicker(target, present, false, (choice) => {
      if (choice) onPick(choice);
    });
  }

  /** Copies the icons set with another icon plugin. What is already picked here is kept. */
  async importFrom(pluginId: string): Promise<void> {
    let stored: unknown;
    try {
      stored = JSON.parse(await this.app.vault.adapter.read(`${this.app.vault.configDir}/plugins/${pluginId}/data.json`));
    } catch {
      new BrandNotice(BRAND, 'warning', 'Nothing to import: that plugin has no data in this vault.');
      return;
    }
    const found: Imported =
      pluginId === ICONIC_ID ? convertIconic(stored) : convertIconize(stored, nameLookup((pack) => this.catalog.namesOf(pack)));
    const added =
      addMissing(this.data.icons, found.icons) + addMissing(this.data.tags, found.tags) + addMissing(this.data.properties, found.properties);
    const rules = addMissingRules(this.data.rules, found.rules);
    await this.saveAndRefresh();
    this.settingTab.update();
    const withRules = rules === 0 ? '' : ` and ${rules.toLocaleString()} rules`;
    const skipped = found.skipped === 0 ? '' : ` ${found.skipped.toLocaleString()} had no counterpart here.`;
    new BrandNotice(BRAND, 'success', `Imported ${added.toLocaleString()} icons${withRules}.${skipped}`);
  }

  private async loadStored(): Promise<void> {
    this.data = withDefaults((await this.loadData()) as Partial<IconAtlasData> | null);
    this.store = new IconStore(this.data.icons);
  }

  private addCommands(): void {
    this.addCommand({
      id: 'change-icon',
      name: 'Change icon of the current file',
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file) return false;
        if (!checking) this.pickForFiles([file]);
        return true;
      },
    });
    this.addCommand({
      id: 'change-tag-icon',
      name: 'Change icon of a tag',
      callback: () => new KeySuggestModal(this.app, this.allTags(), 'Tag', (tag) => this.pickForKey(this.data.tags, tag, `#${tag}`)).open(),
    });
    this.addCommand({
      id: 'change-property-icon',
      name: 'Change icon of a property',
      callback: () =>
        new KeySuggestModal(this.app, this.allProperties(), 'Property', (name) => this.pickForKey(this.data.properties, name, `“${name}”`)).open(),
    });
  }

  /** Commands for the app's command line, which is how an AI agent or a script on this computer sets icons. */
  private addCliCommands(): void {
    const host: CliHost = {
      packs: () => this.catalog.packs().map((pack) => pack.id).filter((id) => !this.data.disabledPacks.includes(id)),
      namesOf: (pack) => this.catalog.namesOf(pack),
      exists: (icon) => this.catalog.has(icon),
      apply: async (path, choice) => {
        const file = this.app.vault.getAbstractFileByPath(normalizePath(path));
        if (!file) return false;
        await this.apply([file], choice);
        return true;
      },
    };
    const path = { value: '<path>', description: 'Path of a file or a folder in the vault', required: true };
    this.registerCliHandler(
      'icon-atlas:search',
      'Find icons by words of their names',
      {
        query: { value: '<words>', description: 'Words of the name, in English', required: true },
        pack: { value: '<pack>', description: 'Only this pack, such as tabler' },
        limit: { value: '<number>', description: 'How many to list (default: 50)' },
      },
      (params) => searchCommand(host, params),
    );
    this.registerCliHandler(
      'icon-atlas:set',
      'Set the icon of a file or a folder',
      {
        path,
        icon: { value: '<pack/name>', description: 'An icon as the search lists it, or an emoji', required: true },
        color: { value: '<color>', description: 'A theme color such as blue, or a value like #7c3aed' },
      },
      (params) => setCommand(host, params),
    );
    this.registerCliHandler('icon-atlas:remove', 'Remove the icon of a file or a folder', { path }, (params) => removeCommand(host, params));
  }

  private registerEvents(): void {
    const { workspace, vault, metadataCache } = this.app;
    const redraw = debounce(() => this.refresh(), SETTLE_MS, true);
    const reloadCustom = debounce(() => void this.reloadCustomIcons(), SETTLE_MS, true);
    const onFolderChange = (path: string): void => {
      if (this.custom.covers(path)) reloadCustom();
    };

    this.registerEvent(workspace.on('file-menu', (menu, file) => this.addMenuItems(menu, [file])));
    this.registerEvent(workspace.on('files-menu', (menu, files) => this.addMenuItems(menu, files)));
    this.registerEvent(workspace.on('layout-change', () => this.onLayoutChange()));
    this.registerEvent(workspace.on('file-open', () => this.onLayoutChange()));
    this.registerEvent(
      vault.on('rename', (file, oldPath) => {
        const moved = this.store.rename(oldPath, file.path);
        const ruled = renameInRules(this.data.rules, oldPath, file.path);
        if (moved || ruled) void this.saveData(this.data);
        onFolderChange(oldPath);
        onFolderChange(file.path);
        this.refresh();
      }),
    );
    this.registerEvent(
      vault.on('delete', (file) => {
        if (this.store.delete(file.path)) void this.saveData(this.data);
        onFolderChange(file.path);
        // The note may have named the icon of its folder.
        redraw();
      }),
    );
    this.registerEvent(vault.on('create', (file) => onFolderChange(file.path)));
    this.registerEvent(vault.on('modify', (file) => onFolderChange(file.path)));
    // A note's own icon, and the tags and properties the rules read, live in the note.
    this.registerEvent(metadataCache.on('changed', () => redraw()));
  }

  private rerenderReadingViews(): void {
    this.app.workspace.iterateAllLeaves((leaf) => {
      if (leaf.view instanceof MarkdownView) leaf.view.previewMode.rerender(true);
    });
  }

  private onLayoutChange(): void {
    const { workspace } = this.app;
    for (const decorator of Object.values(this.rows)) decorator.prune();
    for (const key of Object.keys(VIEW) as (keyof typeof VIEW)[]) {
      for (const leaf of workspace.getLeavesOfType(VIEW[key])) this.rows[key].watch(leaf.view.containerEl);
    }
    for (const leaf of workspace.getLeavesOfType(VIEW.tags)) this.addTagMenu(leaf.view.containerEl);
    // Only the properties of a note are watched, never its text: watching the editor would slow typing down.
    workspace.iterateAllLeaves((leaf) => {
      leaf.view.containerEl.querySelectorAll<HTMLElement>(NOTE_PROPERTIES_SELECTOR).forEach((properties) => this.rows.noteProperties.watch(properties));
    });
    this.tabs.refresh();
    this.titles.refresh();
  }

  private refresh(): void {
    this.revision++;
    this.bookmarks = null;
    this.folderIcons.clear();
    for (const decorator of Object.values(this.rows)) decorator.refresh();
    this.tabs.refresh();
    this.titles.refresh();
    // Makes every editor run its extensions again, which is when the link icons notice the new revision.
    this.app.workspace.updateOptions();
    // Rendered Markdown draws its links once; their icons are brought up to date in place.
    this.app.workspace.iterateAllLeaves((leaf) => refreshRenderedLinks(this.catalog, this.linkSources, leaf.view.containerEl));
  }

  /** The icon shown for a path, or none. */
  private iconFor(path: string, isFolder: boolean): IconChoice | null {
    return resolveIcon({ ...this.lookups, rules: this.data.rules, inherit: this.data.inherit }, path, isFolder);
  }

  /** The icon a note names in its own properties. */
  private noteIcon(path: string): IconChoice | null {
    return this.iconInNote(path, this.data.property);
  }

  /** The icon a note directly inside the folder names for it. Of several such notes the first by path counts. */
  private folderIcon(path: string): IconChoice | null {
    let choice = this.folderIcons.get(path);
    if (choice === undefined) {
      choice = this.findFolderIcon(path);
      this.folderIcons.set(path, choice);
    }
    return choice;
  }

  private findFolderIcon(path: string): IconChoice | null {
    if (this.data.property === '') return null;
    let first: { path: string; choice: IconChoice } | null = null;
    for (const child of this.app.vault.getFolderByPath(path)?.children ?? []) {
      if (first !== null && child.path > first.path) continue;
      const choice = this.iconInNote(child.path, FOLDER_PREFIX + this.data.property);
      if (choice && this.catalog.has(choice.icon)) first = { path: child.path, choice };
    }
    return first?.choice ?? null;
  }

  private iconInNote(path: string, property: string): IconChoice | null {
    if (this.data.property === '' || !path.endsWith('.' + NOTE_EXTENSION)) return null;
    const frontmatter = this.app.metadataCache.getCache(path)?.frontmatter;
    return frontmatter ? parseChoice(frontmatter[property], frontmatter[property + COLOR_SUFFIX]) : null;
  }

  private bookmarkTargets(): Map<string, BookmarkTarget> {
    if (!this.bookmarks) {
      const items = (this.app as AppWithBookmarks).internalPlugins?.getPluginById?.('bookmarks')?.instance?.items;
      this.bookmarks = bookmarkTargets(Array.isArray(items) ? items : []);
      // Rows are drawn in bursts; the map serves one burst and is then read anew, as bookmarks change without an event.
      queueMicrotask(() => (this.bookmarks = null));
    }
    return this.bookmarks;
  }

  private allTags(): string[] {
    const tags = new Set<string>(Object.keys(this.data.tags));
    for (const file of this.app.vault.getMarkdownFiles()) {
      const cache = this.app.metadataCache.getFileCache(file);
      for (const tag of (cache && getAllTags(cache)) ?? []) tags.add(tagKey(tag));
    }
    return [...tags].sort();
  }

  private allProperties(): string[] {
    const names = new Set<string>(Object.keys(this.data.properties));
    for (const file of this.app.vault.getMarkdownFiles()) {
      for (const name of Object.keys(this.app.metadataCache.getFileCache(file)?.frontmatter ?? {})) names.add(name);
    }
    return [...names].sort();
  }

  private addMenuItems(menu: Menu, files: TAbstractFile[]): void {
    menu.addItem((item) =>
      item
        .setSection('action')
        .setTitle('Change icon')
        .setIcon('lucide-smile-plus')
        .onClick(() => this.pickForFiles(files)),
    );
    if (files.some((file) => this.ownIcon(file) !== null)) {
      menu.addItem((item) =>
        item
          .setSection('action')
          .setTitle('Remove icon')
          .setIcon('lucide-eraser')
          .onClick(() => void this.apply(files, null)),
      );
    }
  }

  /** The Tags view has no menu of its own; a right-click on a tag offers its icon. */
  private addTagMenu(view: HTMLElement): void {
    if (this.tagViews.has(view)) return;
    this.tagViews.add(view);
    this.registerDomEvent(view, 'contextmenu', (event) => {
      const target = event.target as Node | null;
      const row = target?.nodeType === Node.ELEMENT_NODE ? (target as Element).closest(TAG_ROW_SELECTOR) : null;
      const tag = tagKey(row?.querySelector('.tree-item-inner')?.textContent ?? '');
      if (tag === '') return;
      const menu = new Menu();
      menu.addItem((item) =>
        item
          .setTitle('Change icon')
          .setIcon('lucide-smile-plus')
          .onClick(() => this.pickForKey(this.data.tags, tag, `#${tag}`)),
      );
      if (Object.prototype.hasOwnProperty.call(this.data.tags, tag)) {
        menu.addItem((item) =>
          item
            .setTitle('Remove icon')
            .setIcon('lucide-eraser')
            .onClick(() => {
              delete this.data.tags[tag];
              void this.saveAndRefresh();
            }),
        );
      }
      menu.showAtMouseEvent(event);
    });
  }

  /** The icon that belongs to the item itself, not one it gets from a rule, a folder or its name. */
  private ownIcon(file: TAbstractFile): IconChoice | null {
    return this.noteIcon(file.path) ?? this.store.get(file.path) ?? null;
  }

  private pickForFiles(files: TAbstractFile[]): void {
    const single = files.length === 1 ? files[0] : null;
    const target = single ? `“${single instanceof TFolder ? single.name : single.name.replace(/\.md$/, '')}”` : `${files.length} items`;
    this.openPicker(target, single ? (this.ownIcon(single) ?? undefined) : undefined, true, (choice) => void this.apply(files, choice));
  }

  /** Picks the icon of a tag or a property, kept in `table` under `key`. */
  private pickForKey(table: Record<string, IconChoice>, key: string, target: string): void {
    const present = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : undefined;
    this.openPicker(target, present, true, (choice) => {
      if (choice) {
        table[key] = choice;
        this.data.recent = rememberRecent(this.data.recent, choice.icon);
      } else {
        delete table[key];
      }
      void this.saveAndRefresh();
    });
  }

  private openPicker(target: string, present: IconChoice | undefined, removable: boolean, onPick: (choice: IconChoice | null) => void): void {
    new IconPickerModal(this.app, this.catalog, {
      target,
      current: present,
      removable,
      recent: this.data.recent,
      disabledPacks: this.data.disabledPacks,
      onPick,
    }).open();
  }

  private async apply(files: TAbstractFile[], choice: IconChoice | null): Promise<void> {
    for (const file of files) {
      // A note that names its icon itself keeps doing so: the property is what gets changed.
      const inNote = this.isNote(file) && (this.noteIcon(file.path) !== null || (choice !== null && this.data.saveToProperty));
      if (inNote) await this.writeProperty(file, choice);
      if (choice && !inNote) this.store.set(file.path, choice);
      else this.store.remove(file.path);
    }
    if (choice) this.data.recent = rememberRecent(this.data.recent, choice.icon);
    await this.saveAndRefresh();
  }

  private isNote(file: TAbstractFile): file is TFile {
    return file instanceof TFile && file.extension === NOTE_EXTENSION && this.data.property !== '';
  }

  private async writeProperty(note: TFile, choice: IconChoice | null): Promise<void> {
    const property = this.data.property;
    await this.app.fileManager.processFrontMatter(note, (frontmatter: Record<string, unknown>) => {
      if (choice) frontmatter[property] = formatIconValue(choice.icon);
      else delete frontmatter[property];
      if (choice?.color !== undefined) frontmatter[property + COLOR_SUFFIX] = choice.color;
      else delete frontmatter[property + COLOR_SUFFIX];
    });
  }
}
