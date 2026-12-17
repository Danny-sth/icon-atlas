# Icon Atlas

Icons for files and folders in [Obsidian](https://obsidian.md), from a curated collection of
over 22,000 icons. Folders and file types get fitting icons on their own; anything else you
pick yourself, with a color if you like. Everything is bundled: no downloads, no network.

![A vault where every folder and attachment has an icon](docs/screenshots/vault.png)

## Features

- **Works the moment it is enabled.** A folder called *Projects*, *Journal*, *Archive* or
  *Templates* gets an icon that fits its name, and so do several hundred other names, in English and in
  Russian (*Проекты*, *Дневник*, *Архив*).
  Images, PDF documents, audio, video, spreadsheets and code get an icon by their type.
- **Pick any icon** for any file or folder: right-click it and choose **Change icon**.
  Select several items to give them the same icon at once.
- **One search across every pack.** Type a word, see every matching icon from all packs.
- **Colors that follow the theme.** Tint an icon with one of the theme's accent colors, and
  it stays right in light and dark mode, or pick any color you want.
- **Folders that open.** Folder icons that have an "open" drawing switch to it when the
  folder is expanded.
- **Icons in tabs.** A tab shows the icon of the file it holds.
- **Offline and private.** The icons are inside the plugin. It makes no network requests and
  collects nothing.
- **Fast.** A pack is unpacked only when an icon from it is first drawn. The picker opens
  instantly and draws icons as you scroll.
- **Desktop and mobile.**

![Six of the packs: Catppuccin, Glyphs Poly, Kameleon, Plump, Stickies and Pixelarticons](docs/screenshots/packs.png)

| Picking an icon | On mobile |
|---|---|
| ![The icon picker: a search for "book" across all packs, tinted orange](docs/screenshots/picker.png) | <img src="docs/screenshots/mobile-files.png" alt="The file list on a phone" width="230"> <img src="docs/screenshots/mobile-picker.png" alt="The icon picker on a phone" width="230"> |

## The collection

Fourteen packs, chosen for the quality of their drawing and for how well they sit next to
text at a small size. Bigger is not better here: no pack is included just to raise the count.

| Pack | Icons | Style | License |
|---|---|---|---|
| [Lucide](https://lucide.dev) | about 1,900 | Outline. The set built into Obsidian | ISC |
| [Tabler](https://tabler.io/icons) | 7,185 | Outline and filled | MIT |
| [Phosphor](https://phosphoricons.com) | 4,553 | Regular, fill and duotone | MIT |
| [Solar](https://www.figma.com/community/file/1166831539721848736) | 1,744 | Bold duotone | CC BY 4.0 |
| [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) | 912 | Colored folders and file types | MIT |
| [Fluent Color](https://github.com/microsoft/fluentui-system-icons) | 199 | Colored, with gradients | MIT |
| [Flat Color](https://github.com/icons8/flat-color-icons) | 329 | Colored, flat | MIT |
| [Catppuccin](https://github.com/catppuccin/vscode-icons) | 657 | Pastel outlines for folders and file types | MIT |
| [Glyphs Poly](https://github.com/gorango/glyphs) | 863 | Colored, soft and rounded | MIT |
| [Kameleon](https://www.streamlinehq.com) | 600 | Colored drawings in round badges | CC BY 4.0 |
| [Plump](https://www.streamlinehq.com) | 1,000 | Blue duotone, chunky | CC BY 4.0 |
| [Stickies](https://www.streamlinehq.com) | 200 | Neon stickers | CC BY 4.0 |
| [Pixelarticons](https://pixelarticons.com) | 1,036 | Pixel art, one color | MIT |
| [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) | 1,596 | Colored emoji, the same on every device | MIT |

A pack you do not use can be switched off in the settings; it then leaves the picker.
Full credits are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Using it

**Pick an icon.** Right-click a file or a folder in the file explorer and choose
**Change icon**. Search, choose a color if you want one, click an icon. The command
**Change icon of the current file** does the same for the note you are in.

**Remove an icon.** Right-click and choose **Remove icon**. The file or folder goes back
to its automatic icon, if it has one.

**Automatic icons.** An icon you picked always wins. Otherwise a folder gets an icon by its
own name, and a file by its name or extension. Notes get none, so a vault of notes stays
calm. Both kinds of automatic icons can be switched off in the settings.

Renaming or moving a file or a folder keeps its icon.

## Installing

In Obsidian, open **Settings → Community plugins → Browse**, search for **Icon Atlas**,
install and enable it.

To install by hand, download `main.js`, `manifest.json` and `styles.css` from the
[latest release](https://github.com/Danny-sth/icon-atlas/releases/latest) into
`<vault>/.obsidian/plugins/icon-atlas/`.

## What you need to know

- **Size.** The plugin is about 4 MB, because the icons are inside it. That is the price of
  working offline and of never loading anything from the internet.
- **Where your choices live.** In the plugin's `data.json`, by file path. If you sync your
  settings between devices, your icons follow.
- **What it touches.** It adds an element in front of names in the file explorer and
  replaces the icon in tab headers. It does not change your notes or their properties.

## Development

```bash
npm install
npm run dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Releases are built by GitHub Actions from a tag,
with a [build attestation](https://github.com/Danny-sth/icon-atlas/attestations); the icon
data is produced from packages pinned in `package-lock.json`, so a release can be rebuilt
byte for byte.

## License

The code is [MIT](LICENSE). The icons belong to their authors and keep their own licenses:
see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
