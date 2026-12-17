import { FuzzySuggestModal, type App } from 'obsidian';

/** Asks which tag or property an icon is for. */
export class KeySuggestModal extends FuzzySuggestModal<string> {
  constructor(
    app: App,
    private readonly keys: readonly string[],
    placeholder: string,
    private readonly onChoose: (key: string) => void,
  ) {
    super(app);
    this.setPlaceholder(placeholder);
  }

  getItems(): string[] {
    return [...this.keys];
  }

  getItemText(key: string): string {
    return key;
  }

  onChooseItem(key: string): void {
    this.onChoose(key);
  }
}
