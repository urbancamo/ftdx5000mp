import { inkBox, pageTitles } from './diagrams.ts';

const word = (text: string, x0: number, y0: number, height: number) => ({ text, x0, y0, x1: x0 + 30, y1: y0 + height });

describe('pageTitles', () => {
  it('reads the large lines at the top of a drawing page, and nothing else', () => {
    expect(pageTitles([
      word('Diagram', 1087, 60.5, 14), word('Circuit', 1039, 60.5, 14), word('TRX', 994, 27, 18), word('Unit', 1035, 27, 18),
      word('', 765, 47, 9), // a symbol-font spacer
      word('REF.', 264, 91, 7), // a table in the drawing
      word('FT', 59, 767, 12), // the footer
    ])).toEqual(['TRX Unit', 'Circuit Diagram']);
  });
});

describe('inkBox', () => {
  const page = () => { const px = new Uint8Array(100 * 50).fill(255); return { width: 100, height: 50, px }; };
  const dot = (p: ReturnType<typeof page>, x: number, y: number) => { p.px[y * p.width + x] = 0; };

  it('is the drawing with a margin, leaving out the titles and footer', () => {
    const p = page();
    dot(p, 20, 12); dot(p, 60, 30);
    dot(p, 90, 3); // title
    dot(p, 10, 47); // footer
    expect(inkBox(p, [{ x0: 80, y0: 0, x1: 100, y1: 6 }, { x0: 0, y0: 45, x1: 100, y1: 50 }], 2)).toEqual([18, 10, 63, 33]);
  });

  it('leaves out ink that spills a little past the words of a title', () => {
    const p = page();
    dot(p, 20, 12); dot(p, 60, 30);
    dot(p, 78, 3); dot(p, 90, 8); // the italic overhang and a descender
    expect(inkBox(p, [{ x0: 79.4, y0: 0, x1: 100, y1: 6.2 }], 2)).toEqual([18, 10, 63, 33]);
  });

  it('keeps its margin short of a title above or a footer below', () => {
    const p = page();
    dot(p, 20, 12); dot(p, 60, 36);
    expect(inkBox(p, [{ x0: 0, y0: 0, x1: 40, y1: 7 }, { x0: 0, y0: 42, x1: 40, y1: 50 }], 8)).toEqual([12, 8, 69, 41]);
  });

  it('stays on the page', () => {
    const p = page();
    dot(p, 0, 0); dot(p, 99, 49);
    expect(inkBox(p, [], 5)).toEqual([0, 0, 100, 50]);
  });

  it('fails on a blank page', () => {
    expect(() => inkBox(page(), [], 2)).toThrow(/blank/);
  });
});
