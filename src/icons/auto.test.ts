import { describe, expect, it } from 'vitest';
import { AUTO_FOLDERS, AUTO_PACK } from '../generated/auto';
import { autoFileIcon, autoFolderIcon, type AutoTables } from './auto';

const tables: AutoTables = {
  pack: 'm',
  folders: { projects: 'folder-project', journal: 'folder-log', 'проекты': 'folder-project', 'счета': 'folder-contract', 'отчеты': 'folder-resource' },
  fileNames: { 'package.json': 'nodejs', makefile: 'makefile', 'readme.md': 'readme' },
  extensions: { json: 'json', gz: 'zip', 'tar.gz': 'tarball', pdf: 'pdf', md: 'markdown' },
};

describe('autoFolderIcon', () => {
  it('goes by the folder’s own name, case ignored', () => {
    expect(autoFolderIcon(tables, 'Projects')).toBe('m:folder-project');
    expect(autoFolderIcon(tables, 'Life/2026/JOURNAL')).toBe('m:folder-log');
  });

  it('ignores the names of parent folders', () => {
    expect(autoFolderIcon(tables, 'Projects/Garden')).toBeNull();
  });

  it('ignores case in any alphabet', () => {
    expect(autoFolderIcon(tables, 'Работа/ПРОЕКТЫ')).toBe('m:folder-project');
  });

  it('reads ё as е', () => {
    expect(autoFolderIcon(tables, 'Отчёты')).toBe('m:folder-resource');
    expect(autoFolderIcon(tables, 'Счёта')).toBe('m:folder-contract');
  });

  it('matches a name stored in decomposed Unicode form, as some file systems keep it', () => {
    expect(autoFolderIcon(tables, 'Проекты'.normalize('NFD'))).toBe('m:folder-project');
    expect(autoFolderIcon(tables, 'Отчёты'.normalize('NFD'))).toBe('m:folder-resource');
  });

  it('does not match properties every object has', () => {
    expect(autoFolderIcon(tables, 'constructor')).toBeNull();
    expect(autoFolderIcon(tables, 'toString')).toBeNull();
  });
});

describe('autoFileIcon', () => {
  it('prefers an exact file name over the extension', () => {
    expect(autoFileIcon(tables, 'app/package.json')).toBe('m:nodejs');
    expect(autoFileIcon(tables, 'app/data.json')).toBe('m:json');
  });

  it('matches names without an extension', () => {
    expect(autoFileIcon(tables, 'Makefile')).toBe('m:makefile');
  });

  it('prefers the longest extension', () => {
    expect(autoFileIcon(tables, 'backup.tar.gz')).toBe('m:tarball');
    expect(autoFileIcon(tables, 'backup.gz')).toBe('m:zip');
  });

  it('ignores case', () => {
    expect(autoFileIcon(tables, 'Scan.PDF')).toBe('m:pdf');
  });

  it('leaves notes unmarked, dots in their names included', () => {
    expect(autoFileIcon(tables, 'Notes/Plan.md')).toBeNull();
    expect(autoFileIcon(tables, 'Notes/v1.2 release.md')).toBeNull();
    expect(autoFileIcon(tables, 'Notes/report.pdf.md')).toBeNull();
  });

  it('still marks a note that has a well-known name', () => {
    expect(autoFileIcon(tables, 'Projects/README.md')).toBe('m:readme');
  });

  it('returns nothing for an unknown extension or no extension', () => {
    expect(autoFileIcon(tables, 'file.xyz')).toBeNull();
    expect(autoFileIcon(tables, 'README')).toBeNull();
  });

  it('does not let a dot in a folder name pass for an extension', () => {
    expect(autoFileIcon(tables, 'archive.pdf/README')).toBeNull();
  });
});

describe('the bundled folder table', () => {
  const tables: AutoTables = { pack: AUTO_PACK, folders: AUTO_FOLDERS, fileNames: {}, extensions: {} };
  const same = (russian: string, english: string): void => {
    const icon = autoFolderIcon(tables, english);
    expect(icon, english).not.toBeNull();
    expect(autoFolderIcon(tables, russian), russian).toBe(icon);
  };

  it('gives a Russian folder name the icon of its English counterpart', () => {
    same('Проекты', 'Projects');
    same('Работа', 'Work');
    same('Дом', 'Home');
    same('Книги', 'Books');
    same('Дневник', 'Journal');
    same('Входящие', 'Inbox');
    same('Архив', 'Archive');
    same('Шаблоны', 'Templates');
    same('Вложения', 'Attachments');
    same('Путешествия', 'Travel');
    same('Учёба', 'Study');
    same('Финансы', 'Finance');
  });

  it('keeps every key in the form the lookup produces', () => {
    for (const key of Object.keys(AUTO_FOLDERS)) {
      expect(key).toBe(key.toLowerCase().normalize('NFC').replace(/ё/g, 'е'));
    }
  });
});
