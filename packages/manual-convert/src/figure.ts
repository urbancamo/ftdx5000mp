// Cutting one figure out of a PDF page, as its section records it.
import { execFileSync } from 'node:child_process';
import type { FigureSource } from '../../library/src/types.ts';
import type { Pdf } from './pdf.ts';

export const DPI = 200;

export function renderFigure(pdf: Pdf, { page, box: [x0, y0, x1, y1], dpi = DPI, gray, blank }: FigureSource, outBase: string): void {
  const px = (pt: number) => Math.round((pt * dpi) / 72);
  pdf.renderPage(page, outBase, dpi, { x: px(x0), y: px(y0), w: px(x1 - x0), h: px(y1 - y0) }, gray);
  if (blank) {
    const rects = blank.map(([a, b, c, d]) => `rectangle ${px(a - x0)},${px(b - y0)} ${px(c - x0)},${px(d - y0)}`);
    execFileSync('magick', [`${outBase}.png`, '-fill', 'white', ...rects.flatMap((r) => ['-draw', r]), `${outBase}.png`]);
  }
  // Sixteen shades keep fine lettering as clear as 256 at about a third of the size (ImageMagick).
  if (gray) execFileSync('magick', [`${outBase}.png`, '-depth', '4', '-define', 'png:compression-level=9', `${outBase}.png`]);
}
