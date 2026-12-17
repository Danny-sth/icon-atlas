# Contributing

Bug reports and pull requests are welcome.

## Layout

| Path | What it is |
|---|---|
| `scripts/packs.mjs` | The curated packs and the vault folder names that get automatic icons |
| `scripts/build-packs.mjs` | Packs the icons into `src/generated/*.js` (not committed; their types are) |
| `src/icons/` | Icon data, automatic icons, search, the store of picked icons. No DOM, fully tested |
| `src/ui/` | File explorer and tab decoration, the picker |
| `styles.css` | Every style of the plugin |

## Commands

```bash
npm install
npm run dev      # pack the icons, then rebuild main.js on change
npm run lint
npm test
npm run build
```

To try a build, copy `main.js`, `manifest.json` and `styles.css` into
`<vault>/.obsidian/plugins/icon-atlas/` and reload the plugin.

## Rules of the road

- **The collection is curated.** A pack is added because it is well drawn, consistent and
  permissively licensed, not because it is large. Every pack costs download size on every
  device; `npm run icons` prints what each one weighs.
- **Icons come from pinned packages.** Packs are read from `@iconify-json/*` at the versions
  in `package-lock.json`, so a release can be rebuilt byte for byte. No icon file is
  committed, and nothing is downloaded at run time.
- **A new pack needs its license** in `THIRD_PARTY_NOTICES.md`.
- **Logic lives in `src/icons/` and has tests.** The code in `src/ui/` only draws.
- **The file explorer is read through its DOM**, by the `data-path` attribute of a row.
  Private fields of the app are off limits, with one exception: the icon slot of a tab
  header, which has no public counterpart.
- The plugin follows the [Obsidian developer policies](https://docs.obsidian.md/Developer+policies):
  no telemetry, no network use, no self-update.
