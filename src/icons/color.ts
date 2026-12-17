/** The accent colors every theme defines as `--color-<name>`. */
export const THEME_COLORS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'pink'] as const;

const HEX = /^#[0-9a-f]{6}$/i;

/** The CSS value of a stored color, or null when the stored value is neither a theme color nor a hex one. */
export function cssColor(color: string | undefined): string | null {
  if (color === undefined) return null;
  if ((THEME_COLORS as readonly string[]).includes(color)) return `var(--color-${color})`;
  return HEX.test(color) ? color : null;
}
