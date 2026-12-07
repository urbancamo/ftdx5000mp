// Thin wrappers over poppler-utils (pdftotext, pdftoppm) for one publication's PDF. Callers pass printed page numbers;
// each publication knows its offset to the PDF's page numbers.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const WORK = fileURLToPath(new URL('../work/', import.meta.url));
/** The library's content root: one folder per publication. */
export const CONTENT_ROOT = fileURLToPath(new URL('../../library/content/', import.meta.url));
export const ASSETS = fileURLToPath(new URL('../../../docs/assets/', import.meta.url));

export interface PdfInfo {
  /** The PDF file, in docs/assets. */
  pdf: string;
  /** PDF page number = printed page + this. */
  printedOffset: number;
  /**
   * Characters the PDF sets in a symbol font, whose text layer has them in the private-use area: each is read back as
   * the character it prints as (the CAT reference's `}`, `_`, `:`, space and ↔).
   */
  symbols?: Record<string, string>;
}

export interface Pdf {
  pdfPage(printed: number): number;
  /** The text of one page, in reading order (columns one after the other). */
  pageText(printed: number): string;
  /** The text of one page laid out as printed: table rows stay on one line. */
  pageLayoutText(printed: number): string;
  /** Each word on the page with its box, in points from the top left. */
  pageWords(printed: number): Word[];
  /** Render one page (or a region of it, in pixels at `dpi`) to a PNG at `outBase`.png. */
  renderPage(printed: number, outBase: string, dpi: number, crop?: { x: number; y: number; w: number; h: number }, gray?: boolean): void;
}

export interface Word { text: string; x0: number; y0: number; x1: number; y1: number }

export function openPdf(info: PdfInfo): Pdf {
  const file = ASSETS + info.pdf;
  const pdfPage = (printed: number) => printed + info.printedOffset;
  const symbols = info.symbols ?? {};
  const pattern = Object.keys(symbols).length ? new RegExp(`[${Object.keys(symbols).join('')}]`, 'g') : undefined;
  const ascii = (s: string) => pattern ? s.replace(pattern, (c) => symbols[c]!) : s;
  const text = (printed: number, extra: string[]) => ascii(
    execFileSync('pdftotext', ['-f', String(pdfPage(printed)), '-l', String(pdfPage(printed)), ...extra, '-enc', 'UTF-8', file, '-'], { encoding: 'utf8', maxBuffer: 1 << 26 }));
  return {
    pdfPage,
    pageText: (printed) => text(printed, []),
    pageLayoutText: (printed) => text(printed, ['-layout']),
    pageWords: (printed) => {
      const html = text(printed, ['-bbox']);
      const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');
      return [...html.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)]
        .map((m) => ({ x0: +m[1]!, y0: +m[2]!, x1: +m[3]!, y1: +m[4]!, text: unescape(m[5]!) }));
    },
    renderPage: (printed, outBase, dpi, crop, gray) => {
      const args = ['-f', String(pdfPage(printed)), '-l', String(pdfPage(printed)), '-r', String(dpi), '-png', '-singlefile'];
      if (crop) args.push('-x', String(crop.x), '-y', String(crop.y), '-W', String(crop.w), '-H', String(crop.h));
      if (gray) args.push('-gray');
      execFileSync('pdftoppm', [...args, file, outBase]);
    },
  };
}
