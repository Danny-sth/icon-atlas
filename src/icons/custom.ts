/** The pack of the user's own icons: images in a folder of the vault. */
export const CUSTOM_PACK = 'custom';

const VECTOR_EXTENSION = 'svg';
const IMAGE_EXTENSIONS = new Set([VECTOR_EXTENSION, 'png', 'jpg', 'jpeg', 'webp', 'gif', 'ico', 'avif', 'bmp']);

function extension(path: string): string {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  return dot <= 0 ? '' : name.slice(dot + 1).toLowerCase();
}

export function isVector(path: string): boolean {
  return extension(path) === VECTOR_EXTENSION;
}

/**
 * The name a file of the icons folder is offered under: its path inside the folder,
 * extension included, so two images that differ only in format stay apart.
 * Null for a file outside the folder or one that is not an image.
 */
export function customIconName(path: string, folder: string): string | null {
  if (folder === '' || !path.startsWith(folder + '/')) return null;
  return IMAGE_EXTENSIONS.has(extension(path)) ? path.slice(folder.length + 1) : null;
}

const PIXEL_LENGTH = /^(\d*\.?\d+)(px)?$/;

function pixels(length: string | null): number {
  const match = PIXEL_LENGTH.exec(length?.trim() ?? '');
  return match ? Number(match[1]) : 0;
}

/** The view box of a drawing that states only its size, or null when the size is not in plain pixels. */
export function viewBoxOfSize(width: string | null, height: string | null): string | null {
  const w = pixels(width);
  const h = pixels(height);
  return w > 0 && h > 0 ? `0 0 ${w} ${h}` : null;
}
