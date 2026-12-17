import { describe, expect, it } from 'vitest';
import { cssColor } from './color';

describe('cssColor', () => {
  it('maps a theme color to its variable, so it follows the theme', () => {
    expect(cssColor('red')).toBe('var(--color-red)');
  });

  it('passes a hex color through', () => {
    expect(cssColor('#1A2b3c')).toBe('#1A2b3c');
  });

  it('refuses anything else, so stored data cannot inject CSS', () => {
    expect(cssColor(undefined)).toBeNull();
    expect(cssColor('crimson')).toBeNull();
    expect(cssColor('#fff')).toBeNull();
    expect(cssColor('red; background: url(x)')).toBeNull();
  });
});
