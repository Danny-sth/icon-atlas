import { Modal, Setting, type App, type ButtonComponent } from 'obsidian';
import type { IconCatalog } from '../icons/IconCatalog';
import type { IconRule, RuleKind, RuleTarget } from '../icons/rules';
import type { IconChoice } from '../icons/types';

const KINDS: Record<RuleKind, string> = {
  folder: 'Is inside a folder',
  name: 'Has a name like',
  tag: 'Note has a tag',
  property: 'Note has a property',
};

const TARGETS: Record<RuleTarget, string> = { all: 'Files and folders', files: 'Files', folders: 'Folders' };

const PATTERN: Record<RuleKind, { name: string; placeholder: string; desc: string }> = {
  folder: { name: 'Folder', placeholder: 'Work/Clients', desc: 'The path of the folder. Everything inside it gets the icon; the folder itself does not.' },
  name: {
    name: 'Name',
    placeholder: 'Meeting *',
    desc: 'Use * for any text and ? for one character, or write a regular expression between slashes: /^\\d{4}-\\d{2}/.',
  },
  tag: { name: 'Tag', placeholder: 'book', desc: 'Tags nested under this one count too.' },
  property: { name: 'Property', placeholder: 'status=done', desc: 'A property name, or a name and the value it must have.' },
};

export interface RuleModalOptions {
  /** The rule to edit, or undefined for a new one. */
  rule: IconRule | undefined;
  /** Opens the icon picker; calls back with the pick. */
  pickIcon: (current: IconChoice | undefined, onPick: (choice: IconChoice) => void) => void;
  onSave: (rule: IconRule) => void;
}

/** The window where a rule is written or changed. */
export class RuleModal extends Modal {
  private kind: RuleKind;
  private pattern: string;
  private target: RuleTarget;
  private choice: IconChoice | undefined;

  constructor(
    app: App,
    private readonly catalog: IconCatalog,
    private readonly options: RuleModalOptions,
  ) {
    super(app);
    this.kind = options.rule?.kind ?? 'folder';
    this.pattern = options.rule?.pattern ?? '';
    this.target = options.rule?.target ?? 'all';
    this.choice = options.rule?.choice;
  }

  onOpen(): void {
    this.setTitle(this.options.rule ? 'Edit rule' : 'New rule');
    this.render();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private render(): void {
    const { contentEl } = this;
    contentEl.empty();
    let save: ButtonComponent | undefined;
    const updateSave = (): void => {
      save?.setDisabled(this.choice === undefined || (this.kind !== 'folder' && this.pattern.trim() === ''));
    };

    new Setting(contentEl).setName('When an item').addDropdown((dropdown) =>
      dropdown
        .addOptions(KINDS)
        .setValue(this.kind)
        .onChange((value) => {
          this.kind = value as RuleKind;
          this.render();
        }),
    );

    const help = PATTERN[this.kind];
    new Setting(contentEl)
      .setName(help.name)
      .setDesc(help.desc)
      .addText((text) =>
        text
          .setPlaceholder(help.placeholder)
          .setValue(this.pattern)
          .onChange((value) => {
            this.pattern = value;
            updateSave();
          }),
      );

    if (this.kind === 'folder' || this.kind === 'name') {
      new Setting(contentEl).setName('Applies to').addDropdown((dropdown) =>
        dropdown
          .addOptions(TARGETS)
          .setValue(this.target)
          .onChange((value) => {
            this.target = value as RuleTarget;
          }),
      );
    }

    const iconSetting = new Setting(contentEl).setName('Icon');
    const preview = this.choice ? this.catalog.render(this.choice, false) : null;
    if (preview) iconSetting.controlEl.appendChild(preview);
    iconSetting.addButton((button) =>
      button.setButtonText(this.choice ? 'Change' : 'Choose').onClick(() =>
        this.options.pickIcon(this.choice, (choice) => {
          this.choice = choice;
          this.render();
        }),
      ),
    );

    new Setting(contentEl).addButton((button) => {
      save = button
        .setButtonText('Save')
        .setCta()
        .onClick(() => {
          if (!this.choice) return;
          this.options.onSave({ kind: this.kind, pattern: this.pattern.trim(), target: this.target, choice: this.choice });
          this.close();
        });
    });
    updateSave();
  }
}
