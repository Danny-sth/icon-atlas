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
  { id: 'catppuccin', package: '@iconify-json/catppuccin', name: 'Catppuccin', colored: true },
  { id: 'glyphs-poly', package: '@iconify-json/glyphs-poly', name: 'Glyphs Poly', colored: true },
  { id: 'streamline-kameleon-color', package: '@iconify-json/streamline-kameleon-color', name: 'Kameleon', colored: true },
  { id: 'streamline-plump-color', package: '@iconify-json/streamline-plump-color', name: 'Plump', colored: true },
  { id: 'streamline-stickies-color', package: '@iconify-json/streamline-stickies-color', name: 'Stickies', colored: true },
  { id: 'pixelarticons', package: '@iconify-json/pixelarticons', name: 'Pixel Art', colored: false },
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
  'folder-global': ['travel', 'travels', 'trips', 'vacation'],
  'folder-skills': ['study', 'studies', 'learning', 'education', 'courses', 'lectures', 'university', 'school'],
};

/**
 * Russian folder names, listed under the English name whose icon they take. Written the
 * way the lookup reads a name: lower case, "е" for "ё".
 */
export const RUSSIAN_FOLDERS = {
  archive: ['архив', 'архивы'],
  attachments: ['вложения', 'файлы', 'медиа'],
  backup: ['бэкап', 'бэкапы', 'резервные копии'],
  books: ['книги', 'библиотека', 'чтение', 'литература', 'источники', 'прочитанное'],
  coding: ['код', 'программирование', 'разработка'],
  config: ['настройки', 'конфиги'],
  contracts: ['договоры', 'контракты'],
  data: ['данные'],
  design: ['дизайн'],
  docs: ['документы', 'доки', 'статьи', 'блог', 'вики', 'база знаний'],
  downloads: ['загрузки'],
  events: ['события', 'мероприятия'],
  finance: ['финансы', 'деньги', 'бюджет', 'здоровье', 'медицина'],
  games: ['игры'],
  home: ['дом', 'личное', 'жизнь', 'семья', 'быт'],
  ideas: ['идеи', 'черновики', 'разное', 'прочее', 'другое'],
  images: ['фото', 'фотографии', 'картинки', 'изображения', 'скриншоты'],
  inbox: ['входящие', 'инбокс'],
  journal: ['дневник', 'дневники', 'журнал', 'ежедневник', 'ежедневные', 'еженедельные'],
  keys: ['ключи', 'пароли', 'секреты'],
  languages: ['языки'],
  links: ['ссылки', 'закладки'],
  mail: ['почта', 'письма'],
  music: ['музыка', 'аудио', 'подкасты'],
  notes: ['заметки', 'записи', 'конспекты'],
  people: ['люди', 'контакты', 'встречи', 'созвоны', 'обзоры'],
  private: ['приватное'],
  projects: ['проекты', 'проект'],
  resources: ['ресурсы', 'материалы', 'отчеты'],
  scripts: ['скрипты'],
  shopping: ['покупки'],
  study: ['учеба', 'обучение', 'образование', 'курсы', 'лекции', 'университет', 'школа'],
  tasks: ['задачи', 'дела', 'цели', 'привычки', 'планы'],
  temp: ['временное'],
  templates: ['шаблоны'],
  tests: ['тесты'],
  tools: ['инструменты'],
  trash: ['корзина'],
  travel: ['путешествия', 'поездки', 'отпуск'],
  video: ['видео', 'фильмы', 'кино'],
  work: ['работа', 'рабочее', 'карьера', 'клиенты'],
};
