import { describe, expect, it } from 'vitest';
import { autoFileIcon, autoFolderIcon, type AutoTables } from './auto';

const tables: AutoTables = {
  pack: 'm',
  folders: { projects: 'folder-project', journal: 'folder-log' },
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
