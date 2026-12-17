import { Menu, Plugin, TFolder, type TAbstractFile } from 'obsidian';
import { AUTO_EXTENSIONS, AUTO_FILE_NAMES, AUTO_FOLDERS, AUTO_PACK } from './generated/auto';
import { PACK_DATA, PACK_INFO, PACK_NAMES } from './generated/packs';
import { autoFileIcon, autoFolderIcon, type AutoTables } from './icons/auto';
import { IconCatalog } from './icons/IconCatalog';
import { IconLibrary } from './icons/IconLibrary';
import { IconStore } from './icons/IconStore';
import type { IconChoice } from './icons/types';
import { rememberRecent, withDefaults, type IconAtlasData } from './settings';
import { IconAtlasSettingTab } from './settingsTab';
import { ExplorerDecorator } from './ui/ExplorerDecorator';
import { IconPickerModal } from './ui/IconPickerModal';
import { TabDecorator } from './ui/TabDecorator';

const AUTO_TABLES: AutoTables = {
  pack: AUTO_PACK,
  folders: AUTO_FOLDERS,
  fileNames: AUTO_FILE_NAMES,
  extensions: AUTO_EXTENSIONS,
};

export default class IconAtlasPlugin extends Plugin {
  data!: IconAtlasData;
  catalog!: IconCatalog;
  private store!: IconStore;
  private explorer!: ExplorerDecorator;
  private tabs!: TabDecorator;

  async onload(): Promise<void> {
    await this.loadStored();
    this.catalog = new IconCatalog(new IconLibrary(PACK_INFO, PACK_DATA, PACK_NAMES));
    this.explorer = new ExplorerDecorator(this.app, this.catalog, (path, isFolder) => this.iconFor(path, isFolder));
    this.tabs = new TabDecorator(this.app, this.catalog, (path) => (this.data.showInTabs ? this.iconFor(path, false) : null));

    this.addSettingTab(new IconAtlasSettingTab(this.app, this));
    this.addCommand({
      id: 'change-icon',
      name: 'Change icon of the current file',
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file) return false;
        if (!checking) this.openPicker([file]);
        return true;
      },
    });

    this.registerEvent(this.app.workspace.on('file-menu', (menu, file) => this.addMenuItems(menu, [file])));
    this.registerEvent(this.app.workspace.on('files-menu', (menu, files) => this.addMenuItems(menu, files)));
    this.registerEvent(
      this.app.vault.on('rename', (file, oldPath) => {
        if (this.store.rename(oldPath, file.path)) void this.saveData(this.data);
        this.tabs.refresh();
      }),
    );
    this.registerEvent(
      this.app.vault.on('delete', (file) => {
        if (this.store.delete(file.path)) void this.saveData(this.data);
      }),
    );
    this.registerEvent(this.app.workspace.on('layout-change', () => this.onLayoutChange()));
    this.registerEvent(this.app.workspace.on('file-open', () => this.tabs.refresh()));
    this.app.workspace.onLayoutReady(() => this.onLayoutChange());
  }

  onunload(): void {
    this.explorer.detach();
    this.tabs.detach();
  }

  /** Another device, or a sync tool, replaced data.json. */
  async onExternalSettingsChange(): Promise<void> {
    await this.loadStored();
    this.refresh();
  }

  async saveAndRefresh(): Promise<void> {
    await this.saveData(this.data);
    this.refresh();
  }

  private async loadStored(): Promise<void> {
    this.data = withDefaults((await this.loadData()) as Partial<IconAtlasData> | null);
    this.store = new IconStore(this.data.icons);
  }

  private onLayoutChange(): void {
    this.explorer.attach();
    this.tabs.refresh();
  }

  private refresh(): void {
    this.explorer.refresh();
    this.tabs.refresh();
  }

  /** The icon shown for a path: the picked one, else the automatic one, else none. */
  private iconFor(path: string, isFolder: boolean): IconChoice | null {
    const picked = this.store.get(path);
    if (picked) return picked;
    if (isFolder) {
      const icon = this.data.autoFolders ? autoFolderIcon(AUTO_TABLES, path) : null;
      return icon === null ? null : { icon };
    }
    const icon = this.data.autoFiles ? autoFileIcon(AUTO_TABLES, path) : null;
    return icon === null ? null : { icon };
  }

  private addMenuItems(menu: Menu, files: TAbstractFile[]): void {
    menu.addItem((item) =>
      item
        .setSection('action')
        .setTitle('Change icon')
        .setIcon('lucide-smile-plus')
        .onClick(() => this.openPicker(files)),
    );
    if (files.some((file) => this.store.get(file.path) !== undefined)) {
      menu.addItem((item) =>
        item
          .setSection('action')
          .setTitle('Remove icon')
          .setIcon('lucide-eraser')
          .onClick(() => void this.apply(files, null)),
      );
    }
  }

  private openPicker(files: TAbstractFile[]): void {
    const single = files.length === 1 ? files[0] : null;
    new IconPickerModal(this.app, this.catalog, {
      target: single ? `“${single instanceof TFolder ? single.name : single.name.replace(/\.md$/, '')}”` : `${files.length} items`,
      current: single ? this.store.get(single.path) : undefined,
      recent: this.data.recent,
      disabledPacks: this.data.disabledPacks,
      onPick: (choice) => void this.apply(files, choice),
    }).open();
  }

  private async apply(files: TAbstractFile[], choice: IconChoice | null): Promise<void> {
    for (const file of files) {
      if (choice) this.store.set(file.path, choice);
      else this.store.remove(file.path);
    }
    if (choice) this.data.recent = rememberRecent(this.data.recent, choice.icon);
    await this.saveAndRefresh();
  }
}
