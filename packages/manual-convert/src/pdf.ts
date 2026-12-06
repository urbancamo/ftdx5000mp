// Thin wrappers over poppler-utils (pdftotext, pdftoppm). Page numbers here are PDF page numbers;
// the manual's printed page numbers are two lower (printed p. 1 is PDF p. 3).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const PDF = fileURLToPath(new URL('../../../docs/assets/FTDX5000_OM_ENG_EH036H207.pdf', import.meta.url));
export const WORK = fileURLToPath(new URL('../work/', import.meta.url));
export const CONTENT = fileURLToPath(new URL('../../manual/content/', import.meta.url));

export const PRINTED_OFFSET = 2;
export const pdfPage = (printed: number): number => printed + PRINTED_OFFSET;

/** The text of one PDF page, in reading order (columns one after the other). */
export function pageText(page: number): string {
  return execFileSync('pdftotext', ['-f', String(page), '-l', String(page), '-enc', 'UTF-8', PDF, '-'], { encoding: 'utf8' });
}

/** The text of one PDF page laid out as printed: table rows stay on one line. */
export function pageLayoutText(page: number): string {
  return execFileSync('pdftotext', ['-f', String(page), '-l', String(page), '-layout', '-enc', 'UTF-8', PDF, '-'], { encoding: 'utf8' });
}

/** Render one PDF page (or a region of it, in pixels at `dpi`) to a PNG at `outBase`.png. */
export function renderPage(page: number, outBase: string, dpi: number, crop?: { x: number; y: number; w: number; h: number }): void {
  const args = ['-f', String(page), '-l', String(page), '-r', String(dpi), '-png', '-singlefile'];
  if (crop) args.push('-x', String(crop.x), '-y', String(crop.y), '-W', String(crop.w), '-H', String(crop.h));
  execFileSync('pdftoppm', [...args, PDF, outBase]);
}
