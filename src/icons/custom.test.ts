import { describe, expect, it } from 'vitest';
import { customIconName, isVector, viewBoxOfSize } from './custom';

describe('customIconName', () => {
  it('names an image by its path inside the folder', () => {
    expect(customIconName('Icons/logo.svg', 'Icons')).toBe('logo.svg');
    expect(customIconName('Meta/Icons/brands/acme.PNG', 'Meta/Icons')).toBe('brands/acme.PNG');
  });

  it('refuses files outside the folder, the folder’s namesakes and files that are not images', () => {
    expect(customIconName('Other/logo.svg', 'Icons')).toBeNull();
    expect(customIconName('Icons old/logo.svg', 'Icons')).toBeNull();
    expect(customIconName('Icons/readme.md', 'Icons')).toBeNull();
    expect(customIconName('Icons/svg', 'Icons')).toBeNull();
    expect(customIconName('Icons/.svg', 'Icons')).toBeNull();
  });

  it('offers nothing when no folder is set', () => {
    expect(customIconName('logo.svg', '')).toBeNull();
  });
});

describe('isVector', () => {
  it('goes by the extension, case ignored', () => {
    expect(isVector('a/b.SVG')).toBe(true);
    expect(isVector('a/b.png')).toBe(false);
    expect(isVector('a.svg/b')).toBe(false);
  });
});

describe('viewBoxOfSize', () => {
  it('turns a size into a view box, units ignored', () => {
    expect(viewBoxOfSize('24', '24')).toBe('0 0 24 24');
    expect(viewBoxOfSize('32px', '16px')).toBe('0 0 32 16');
  });

  it('gives up on a missing or relative size', () => {
    expect(viewBoxOfSize(null, '24')).toBeNull();
    expect(viewBoxOfSize('100%', '100%')).toBeNull();
    expect(viewBoxOfSize('2em', '2em')).toBeNull();
    expect(viewBoxOfSize('auto', '24')).toBeNull();
    expect(viewBoxOfSize('0', '24')).toBeNull();
  });
});
