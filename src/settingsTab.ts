import { PluginSettingTab, type App, type Setting, type SettingDefinitionItem } from 'obsidian';
import type { PackInfo } from './icons/types';
import type IconAtlasPlugin from './main';
import type { IconAtlasData } from './settings';

type ToggleKey = 'autoFolders' | 'autoFiles' | 'showInTabs';

export class IconAtlasSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: IconAtlasPlugin) {
    super(app, plugin);
  }

  getSettingDefinitions(): SettingDefinitionItem<ToggleKey>[] {
    return [
      {
        name: 'Automatic folder icons',
        desc: 'Give a folder an icon that fits its name: projects, archive, journal, templates and several hundred more. An icon you pick yourself always wins.',
        control: { type: 'toggle', key: 'autoFolders' },
      },
      {
        name: 'Automatic file icons',
        desc: 'Give files other than notes an icon that fits their type: images, PDF documents, audio, video, spreadsheets, code.',
        aliases: ['extension', 'type'],
        control: { type: 'toggle', key: 'autoFiles' },
      },
      {
        name: 'Icons in tabs',
        desc: 'Show the icon of a file in the header of its tab.',
        control: { type: 'toggle', key: 'showInTabs' },
      },
      {
        type: 'group',
        heading: 'Icon packs',
        items: this.plugin.catalog.packs().map((pack) => ({
          name: pack.name,
          desc: `${pack.count.toLocaleString()} icons by ${pack.author}. ${pack.license} license.`,
          render: (setting: Setting) => this.renderPack(setting, pack),
        })),
      },
    ];
  }

  getControlValue(key: ToggleKey): IconAtlasData[ToggleKey] {
    return this.plugin.data[key];
  }

  async setControlValue(key: ToggleKey, value: unknown): Promise<void> {
    this.plugin.data[key] = value === true;
    await this.plugin.saveAndRefresh();
  }

  /** A pack that is switched off leaves the picker; icons already picked from it stay. */
  private renderPack(setting: Setting, pack: PackInfo): void {
    setting.addToggle((toggle) =>
      toggle
        .setTooltip('Offer in the icon picker')
        .setValue(!this.plugin.data.disabledPacks.includes(pack.id))
        .onChange(async (enabled) => {
          const others = this.plugin.data.disabledPacks.filter((id) => id !== pack.id);
          this.plugin.data.disabledPacks = enabled ? others : [...others, pack.id];
          await this.plugin.saveAndRefresh();
        }),
    );
  }
}
