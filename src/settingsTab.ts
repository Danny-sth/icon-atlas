import { PluginSettingTab, type App, type Setting, type SettingDefinitionItem } from 'obsidian';
import { CUSTOM_PACK } from './icons/custom';
import { describeRule, type IconRule } from './icons/rules';
import type { PackInfo } from './icons/types';
import { ICONIC_ID } from './import/iconic';
import { ICONIZE_ID } from './import/iconize';
import type IconAtlasPlugin from './main';
import type { IconAtlasData } from './settings';
import { RuleModal } from './ui/RuleModal';

type ToggleKey = 'autoFolders' | 'autoFiles' | 'inherit' | 'showInTabs' | 'showInLinks' | 'showInTitle' | 'saveToProperty';
type TextKey = 'property' | 'customFolder';
type ControlKey = ToggleKey | TextKey;

const TEXT_KEYS: readonly string[] = ['property', 'customFolder'] satisfies TextKey[];

export class IconAtlasSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: IconAtlasPlugin) {
    super(app, plugin);
  }

  getSettingDefinitions(): SettingDefinitionItem<ControlKey>[] {
    return [
      {
        type: 'group',
        heading: 'Automatic icons',
        items: [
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
            name: 'Inherit the icon of a folder',
            desc: 'A file without an icon of its own takes the icon you picked for the nearest folder above it.',
            control: { type: 'toggle', key: 'inherit' },
          },
        ],
      },
      {
        type: 'list',
        heading: 'Rules',
        emptyState: 'No rules yet. A rule gives an icon to everything in a folder, to every name of a kind, or to every note with a tag or a property.',
        items: this.plugin.data.rules.map((rule, index) => ({
          name: describeRule(rule),
          render: (setting: Setting) => this.renderRule(setting, rule, index),
        })),
        onReorder: (from, to) => {
          const rules = this.plugin.data.rules;
          rules.splice(to, 0, ...rules.splice(from, 1));
          void this.saveAndUpdate();
        },
        onDelete: (index) => {
          this.plugin.data.rules.splice(index, 1);
          void this.saveAndUpdate();
        },
        addItem: { name: 'Add rule', action: () => this.editRule(undefined, this.plugin.data.rules.length) },
      },
      {
        type: 'group',
        heading: 'Where icons show',
        items: [
          {
            name: 'Icons in tabs',
            desc: 'Show the icon of a file in the header of its tab.',
            control: { type: 'toggle', key: 'showInTabs' },
          },
          {
            name: 'Icons in links',
            desc: 'Show the icon of a file in front of the links that lead to it.',
            control: { type: 'toggle', key: 'showInLinks' },
          },
          {
            name: 'Icon above the title',
            desc: 'Show the icon of a note above its title.',
            control: { type: 'toggle', key: 'showInTitle' },
          },
        ],
      },
      {
        type: 'group',
        heading: 'Icons in note properties',
        items: [
          {
            name: 'Icon property',
            desc: 'A note can name its own icon in this property, as in “tabler/book”, and its color in the property of the same name ending in “-color”. With “folder-” in front, the property names the icon of the folder the note is in. Leave empty to not read notes.',
            aliases: ['frontmatter', 'yaml'],
            control: { type: 'text', key: 'property', placeholder: 'icon' },
          },
          {
            name: 'Save picked icons to the note',
            desc: 'Write the icon you pick for a note to its properties, so that it travels with the note. Icons of folders and other files stay in the plugin’s data.',
            control: { type: 'toggle', key: 'saveToProperty' },
          },
        ],
      },
      {
        type: 'group',
        heading: 'Your own icons',
        items: [
          {
            name: 'Icons folder',
            desc: 'Images in this folder of the vault are offered in the icon picker as “My icons”: SVG drawings, PNG, JPEG, WebP, GIF and ICO pictures.',
            aliases: ['custom', 'svg', 'png'],
            control: { type: 'folder', key: 'customFolder', placeholder: 'Folder' },
          },
        ],
      },
      {
        type: 'group',
        heading: 'Import',
        items: [
          {
            name: 'Import from Iconize',
            desc: 'Copy the icons you set with the Iconize plugin. Icons you already picked here are kept.',
            action: () => void this.plugin.importFrom(ICONIZE_ID),
          },
          {
            name: 'Import from Iconic',
            desc: 'Copy the icons of files, folders, tags and properties you set with the Iconic plugin. Icons you already picked here are kept.',
            action: () => void this.plugin.importFrom(ICONIC_ID),
          },
        ],
      },
      {
        type: 'group',
        heading: 'Icon packs',
        // The user's own icons are switched off by clearing their folder, not here.
        items: this.plugin.catalog.packs().filter((pack) => pack.id !== CUSTOM_PACK).map((pack) => ({
          name: pack.name,
          desc: `${pack.count.toLocaleString()} icons by ${pack.author}. ${pack.license} license.`,
          render: (setting: Setting) => this.renderPack(setting, pack),
        })),
      },
    ];
  }

  getControlValue(key: ControlKey): IconAtlasData[ControlKey] {
    return this.plugin.data[key];
  }

  async setControlValue(key: ControlKey, value: unknown): Promise<void> {
    if (TEXT_KEYS.includes(key)) {
      const text = typeof value === 'string' ? value.trim().replace(/^\/+|\/+$/g, '') : '';
      this.plugin.data[key as TextKey] = text;
      if (key === 'customFolder') await this.plugin.reloadCustomIcons();
    } else {
      this.plugin.data[key as ToggleKey] = value === true;
    }
    await this.plugin.saveAndRefresh();
  }

  private async saveAndUpdate(): Promise<void> {
    await this.plugin.saveAndRefresh();
    this.update();
  }

  private renderRule(setting: Setting, rule: IconRule, index: number): void {
    const preview = this.plugin.catalog.render(rule.choice, false);
    if (preview) setting.controlEl.appendChild(preview);
    setting.addExtraButton((button) =>
      button
        .setIcon('lucide-pencil')
        .setTooltip('Edit rule')
        .onClick(() => this.editRule(rule, index)),
    );
  }

  private editRule(rule: IconRule | undefined, index: number): void {
    new RuleModal(this.app, this.plugin.catalog, {
      rule,
      pickIcon: (current, onPick) => this.plugin.pickIcon('the rule', current, onPick),
      onSave: (saved) => {
        this.plugin.data.rules[index] = saved;
        void this.saveAndUpdate();
      },
    }).open();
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
