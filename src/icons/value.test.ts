import { describe, expect, it } from 'vitest';
import { formatIconValue, isEmoji, parseChoice, parseColorValue, parseIconValue } from './value';

describe('parseIconValue', () => {
  it('takes an icon id as it is', () => {
    expect(parseIconValue('tabler:book')).toBe('tabler:book');
    expect(parseIconValue('  ph:star-fill ')).toBe('ph:star-fill');
  });

  it('reads the form written into a note’s property', () => {
    expect(parseIconValue('tabler/book')).toBe('tabler:book');
    expect(parseIconValue('custom/brands/acme.svg')).toBe('custom:brands/acme.svg');
  });

  it('reads names whatever their case, but keeps the case of the user’s own files', () => {
    expect(parseIconValue('TABLER/Book')).toBe('tabler:book');
    expect(parseIconValue('Lucide-Rocket')).toBe('lucide:rocket');
    expect(parseIconValue('Custom/Brands/Acme.svg')).toBe('custom:Brands/Acme.svg');
  });

  it('reads the app’s own icon names', () => {
    expect(parseIconValue('lucide-book-open')).toBe('lucide:book-open');
  });

  it('reads an emoji', () => {
    expect(parseIconValue('📚')).toBe('emoji:📚');
    expect(parseIconValue('👨‍👩‍👧')).toBe('emoji:👨‍👩‍👧');
    expect(parseIconValue('🇧🇷')).toBe('emoji:🇧🇷');
  });

  it('refuses what is not an icon', () => {
    expect(parseIconValue('book')).toBeNull();
    expect(parseIconValue('')).toBeNull();
    expect(parseIconValue(':book')).toBeNull();
    expect(parseIconValue('/book')).toBeNull();
    expect(parseIconValue('book/')).toBeNull();
    expect(parseIconValue('lucide-')).toBeNull();
    expect(parseIconValue(42)).toBeNull();
    expect(parseIconValue(['tabler:book'])).toBeNull();
    expect(parseIconValue(null)).toBeNull();
  });
});

describe('isEmoji', () => {
  it('tells an emoji from text that contains one', () => {
    expect(isEmoji('🚀')).toBe(true);
    expect(isEmoji('1️⃣')).toBe(true);
    expect(isEmoji('go 🚀')).toBe(false);
    expect(isEmoji('abc')).toBe(false);
    expect(isEmoji('7')).toBe(false);
  });
});

describe('parseColorValue', () => {
  it('reads theme colors and hex values, case ignored', () => {
    expect(parseColorValue('Red')).toBe('red');
    expect(parseColorValue('#A1B2C3')).toBe('#a1b2c3');
  });

  it('refuses anything else', () => {
    expect(parseColorValue('crimson')).toBeUndefined();
    expect(parseColorValue('#abc')).toBeUndefined();
    expect(parseColorValue(3)).toBeUndefined();
  });
});

describe('parseChoice', () => {
  it('joins an icon and its color', () => {
    expect(parseChoice('tabler:book', 'blue')).toEqual({ icon: 'tabler:book', color: 'blue' });
  });

  it('drops a color it cannot read and keeps the icon', () => {
    expect(parseChoice('tabler:book', 'nope')).toEqual({ icon: 'tabler:book' });
  });

  it('is nothing without a readable icon', () => {
    expect(parseChoice(undefined, 'blue')).toBeNull();
  });
});

describe('formatIconValue', () => {
  it('writes what parseIconValue reads back', () => {
    for (const id of ['tabler:book', 'lucide:book-open', 'emoji:📚', 'custom:brands/acme.svg']) {
      expect(parseIconValue(formatIconValue(id))).toBe(id);
    }
  });

  it('writes an emoji as itself and any other icon without a colon', () => {
    expect(formatIconValue('emoji:📚')).toBe('📚');
    expect(formatIconValue('tabler:book')).toBe('tabler/book');
  });
});
