# Icon Atlas

Icons for files and folders in [Obsidian](https://obsidian.md), from a curated collection of
over 20,000 icons. Folders and file types get fitting icons on their own; anything else you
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
- **An icon that lives in the note.** A note can name its icon in a property
  (`icon: tabler/book`), so the icon travels with the note and syncs with it.
- **Ready for AI agents.** An agent sets icons by writing a property into a note, for the note
  or for its folder, or through Obsidian's command line, with a search over all the names.
  [How](#for-ai-agents).
- **Icons where the note is mentioned.** The icon of a note shows above its title, in its
  tab, and in front of every link that leads to it.
- **Rules.** Give an icon to everything in a folder, to every name that fits a pattern, or to
  every note with a tag or a property. Files can also inherit the icon of their folder.
- **Tags, properties and bookmarks.** Tags and properties get icons of their own; a bookmark
  shows the icon of the file or folder it points at.
- **Your own icons.** Point the plugin at a folder of SVG or PNG images in your vault and
  they join the picker.
- **Import from Iconize and Iconic.** One click copies the icons you set there.
- **Colors that follow the theme.** Tint an icon with one of the theme's accent colors, and
  it stays right in light and dark mode, or pick any color you want.
- **Folders that open.** Folder icons that have an "open" drawing switch to it when the
  folder is expanded.
- **Icons in tabs.** A tab shows the icon of the file it holds.
- **Offline and private.** The icons are inside the plugin. It makes no network requests and
  collects nothing.
- **Fast.** A pack is unpacked only when an icon from it is first drawn. The picker opens
  instantly and draws icons as you scroll. The text of a note is never watched, so typing
  stays as fast as without the plugin.
- **Desktop and mobile.**

![A note with its icon above the title, icons in links, on properties and on tags](docs/screenshots/note.png)

![Four of the packs: Catppuccin, Kameleon, Stickies and Pixelarticons](docs/screenshots/packs.png)

| Picking an icon | On mobile |
|---|---|
| ![The icon picker: a search for "book" across all packs, tinted orange](docs/screenshots/picker.png) | <img src="docs/screenshots/mobile-files.png" alt="The file list on a phone" width="230"> <img src="docs/screenshots/mobile-picker.png" alt="The icon picker on a phone" width="230"> |

## The collection

Twelve packs, chosen for the quality of their drawing and for how well they sit next to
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
| [Kameleon](https://www.streamlinehq.com) | 600 | Colored drawings in round badges | CC BY 4.0 |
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

**An icon in the note itself.** Add the property `icon` to a note: `tabler/book`, `lucide/star`
or an emoji. The pack comes first, then the name of the icon, as the picker shows it when you
hover over an icon. A color goes into `icon-color`: `red`, `orange`, `yellow`, `green`, `cyan`,
`blue`, `purple`, `pink`, or a hex value such as `#7c3aed`. To have the picker write these
properties for you, switch on **Save picked icons to the note** in the settings. The name of
the property can be changed there too. A name that no pack has is passed over, and the note
gets the icon it would have had without the property.

**The icon of a folder in a note.** The property `folder-icon` in any note directly inside a
folder names the icon of that folder, with `folder-icon-color` for its color. An icon you pick
for the folder yourself wins over it. If several notes name one, the first by name counts.

**Rules.** In the settings, under **Rules**, add a rule and choose what it looks at:

| A rule for | Example | Gets the icon |
|---|---|---|
| A folder | `Daily` | Everything inside the folder |
| A name | `Meeting *`, `*.pdf`, `/^\d{4}-\d{2}-\d{2}$/` | Every file or folder with such a name |
| A tag | `book` | Every note tagged `#book` or `#book/…` |
| A property | `status=done` | Every note with that property, or that value |

Rules are tried from the top; drag them to reorder. With **Inherit the icon of a folder**
switched on, a file without an icon of its own takes the icon you picked for the nearest
folder above it, or the one a note there names for that folder.

![The list of rules in the settings](docs/screenshots/rules.png)

**Which icon wins.** The icon a note names in its properties, then the icon you picked,
for a folder then the one a note inside names, then the first rule that matches, then the
inherited icon of a folder, then the automatic one.

```mermaid
flowchart LR
    subgraph sources ["Resolution Order (first match wins)"]
        direction TB
        s1["1. Note frontmatter<br/>icon / icon-color"] --> s2["2. Manual pick (data.json)<br/>picker or obsidian icon-atlas:set"]
        s2 --> s3["3. Folder note property<br/>folder-icon / folder-icon-color"]
        s3 --> s4["4. Ordered rules<br/>folder · glob/regex · #tag · property"]
        s4 --> s5["5. Folder inheritance<br/>&amp; 6. Auto EN/RU name / file-type dictionary"]
    end

    subgraph assets ["Offline Icon Engine"]
        packs["12 Bundled Packs (20,000+ icons)<br/>lazy-unpacked on first draw"]
        custom["Vault Custom Icons Folder<br/>sanitized SVG &amp; raster images"]
    end

    subgraph ui ["Rendered Surfaces"]
        targets["File Explorer · Note Title · Tabs<br/>Inline Links · Tags · Properties · Bookmarks"]
    end

    sources --> assets --> ui
```

**Tags and properties.** Right-click a tag in the Tags view and choose **Change icon**, or
run the command **Change icon of a tag**. A tag nested under a tag with an icon takes that
icon. For a property, run **Change icon of a property**; the icon shows in the properties of
every note and in the list of all properties.

**Your own icons.** In the settings, choose an **Icons folder**. Its SVG, PNG, JPEG, WebP,
GIF and ICO files appear in the picker as **My icons**. An SVG drawn with `currentColor`
follows the theme and can be tinted. Scripts inside an SVG are removed before it is shown.

**Coming from Iconize or Iconic.** In the settings, under **Import**, press the button for
the plugin you used. Iconize: icons from Lucide, Tabler and Feather, and emoji, are matched
by name, and its custom rules become rules on the name here; a rule on the whole path has no
counterpart and is left out. Iconic: icons of files, folders, tags and properties are copied.
The import adds to what you have here and never replaces an icon you already picked, so it is
safe to run twice. The message at the end says how many icons had no counterpart. Afterwards
disable the other plugin and restart Obsidian, or its icons stay on screen next to these.

## For AI agents

**By writing notes.** Works for any agent that can edit the vault, also where Obsidian is not
running, for example over the MCP server of
[Cipher Sync](https://github.com/Danny-sth/cipher-sync):

```yaml
---
icon: tabler/book          # this note
icon-color: blue
folder-icon: ph/books-fill # the folder this note is in
folder-icon-color: orange
---
```

All bundled names are listed in [docs/icon-names.txt](docs/icon-names.txt), one a line, as the
properties take them. Icons of [Lucide](https://lucide.dev/icons) are written `lucide/name`;
an emoji is written as itself.

**Through the command line.** With Obsidian running on the same computer and its
[command line interface](https://help.obsidian.md/cli) switched on:

```bash
obsidian icon-atlas:search query="open book" limit=10
obsidian icon-atlas:set path="Projects" icon=tabler/book color=blue
obsidian icon-atlas:remove path="Projects"
```

The path is that of a file or a folder in the vault; a note is given with its `.md`.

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
