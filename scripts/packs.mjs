/**
 * The curated icon packs. Each one is taken from its Iconify JSON package, pinned in
 * package-lock.json, and optionally narrowed to the styles worth shipping.
 *
 * `keep` decides whether an icon ships; it gets the icon name and a test for names in the pack.
 */
const SKIN_TONE = /-(light|medium-light|medium|medium-dark|dark)$/;
const PHOSPHOR_DROPPED = /-(bold|light|thin)$/;
const FLUENT_SIZE = /-(\d+)$/;
const FLUENT_SIZES = [12, 16, 20, 24, 28, 32, 48];
const SOLAR_KEPT = /-bold-duotone$/;

export const PACKS = [
  { id: 'tabler', package: '@iconify-json/tabler', name: 'Tabler', colored: false },
  { id: 'ph', package: '@iconify-json/ph', name: 'Phosphor', colored: false, keep: (name) => !PHOSPHOR_DROPPED.test(name) },
  { id: 'solar', package: '@iconify-json/solar', name: 'Solar', colored: false, keep: (name) => SOLAR_KEPT.test(name) },
  { id: 'material-icon-theme', package: '@iconify-json/material-icon-theme', name: 'Material', colored: true },
  {
    id: 'fluent-color', package: '@iconify-json/fluent-color', name: 'Fluent Color', colored: true,
    // Each drawing comes in several pixel sizes ("book-16", "book-48"); only the most detailed one ships.
    keep: (name, exists) => {
      const size = FLUENT_SIZE.exec(name);
      if (!size) return true;
      const base = name.slice(0, size.index);
      return !FLUENT_SIZES.some((larger) => larger > Number(size[1]) && exists(`${base}-${larger}`));
    },
  },
  { id: 'flat-color-icons', package: '@iconify-json/flat-color-icons', name: 'Flat Color', colored: true },
  {
    id: 'fluent-emoji-flat', package: '@iconify-json/fluent-emoji-flat', name: 'Fluent Emoji', colored: true,
    // One emoji per gesture: the five skin-tone variants of each are left out.
    keep: (name, exists) => !(SKIN_TONE.test(name) && exists(`${name.replace(SKIN_TONE, '')}-medium-dark`)),
  },
];

/** The pack whose folder-name and file-extension tables drive automatic icons. */
export const AUTO_PACK = 'material-icon-theme';

/**
 * Folder names common in note vaults that the Material table, made for source trees,
 * does not know. Values are Material folder icons.
 */
export const VAULT_FOLDERS = {
  'folder-archive': ['archives', 'archived'],
  'folder-attachment': ['attachments', 'assets', 'files', 'media'],
  'folder-bibliography': ['books', 'library', 'reading', 'literature', 'sources', 'references'],
  'folder-content': ['notes', 'zettelkasten', 'slipbox', 'permanent', 'evergreen'],
  'folder-download': ['inbox', 'clippings', 'capture', 'fleeting'],
  'folder-home': ['personal', 'life', 'family'],
  'folder-job': ['work', 'career', 'clients'],
  'folder-log': ['journal', 'journals', 'daily', 'dailies', 'diary', 'weekly', 'monthly', 'periodic', 'logs'],
  'folder-project': ['projects'],
  'folder-resource': ['resources', 'areas'],
  'folder-review': ['reviews', 'meetings', 'people', 'contacts'],
  'folder-tasks': ['tasks', 'todo', 'todos', 'goals', 'habits'],
  'folder-template': ['templates', 'templater'],
  'folder-trash': ['trash'],
  'folder-secure': ['finance', 'finances', 'money', 'health', 'medical'],
  'folder-obsidian': ['obsidian', 'vault', 'meta'],
  'folder-other': ['ideas', 'misc', 'other', 'drafts'],
  'folder-python': ['coding', 'code', 'dev', 'programming'],
};
