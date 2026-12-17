/** Facts about a bundled icon pack, shown in the picker and in the settings. */
export interface PackInfo {
  id: string;
  name: string;
  /** Colored packs carry their own palette; the others follow the text color and can be tinted. */
  colored: boolean;
  count: number;
  author: string;
  license: string;
  url: string;
}

/** An icon ready to be drawn: the inner markup of an `<svg>` and its view box. */
export interface IconMarkup {
  body: string;
  viewBox: string;
}

/** What the user picked for a file or a folder. `icon` is `<pack>:<name>`. */
export interface IconChoice {
  icon: string;
  /** A theme color name (`red`, `blue`, …) or a hex value. Only tints packs that are not colored. */
  color?: string;
}
