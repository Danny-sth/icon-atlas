import { describe, expect, it } from 'vitest';
import { tagChoice, tagKey } from './tags';

const book = { icon: 'a:book' };
const fiction = { icon: 'a:fiction' };

describe('tagKey', () => {
  it('drops the hash and the spaces around', () => {
    expect(tagKey(' #Book/Fiction ')).toBe('Book/Fiction');
    expect(tagKey('book')).toBe('book');
  });
});

describe('tagChoice', () => {
  it('finds a tag whatever its case and with or without the hash', () => {
    expect(tagChoice({ Book: book }, '#book')).toBe(book);
  });

  it('gives a nested tag the icon of the nearest tag above it', () => {
    const tags = { book, 'book/fiction': fiction };
    expect(tagChoice(tags, 'book/history')).toBe(book);
    expect(tagChoice(tags, 'book/fiction/scifi')).toBe(fiction);
    expect(tagChoice(tags, 'book/fiction')).toBe(fiction);
  });

  it('does not confuse a tag with one that only starts the same', () => {
    expect(tagChoice({ book }, 'bookmark')).toBeNull();
  });

  it('has nothing for an unknown or empty tag', () => {
    expect(tagChoice({ book }, 'film')).toBeNull();
    expect(tagChoice({ book }, '#')).toBeNull();
  });
});
