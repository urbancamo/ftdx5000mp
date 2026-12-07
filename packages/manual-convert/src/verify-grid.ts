// Check each drawing's grid against its parts list: OCR the labels (black line work only, four orientations) and count
// how often a part that is found lies in the square the list gives. A wrong origin, a rotated drawing or a list that
// uses other coordinates all show up as a low share. Needs tesseract and ImageMagick; slow.
// Usage: node src/verify-grid.ts [work folder]   (reuses OCR output already there)
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { lotsOverlap, squareOf, type Layout, type Part } from '../../library/src/parts.ts';
import { contentDir } from './content.ts';
import { ASSETS, WORK } from './pdf.ts';

const run = promisify(execFile);
const dir = process.argv[2] ?? join(WORK, 'technical-supplement', 'ocr');
mkdirSync(dir, { recursive: true });
const content = contentDir('technical-supplement');
const layouts = JSON.parse(readFileSync(join(content, 'layouts', 'layouts.json'), 'utf8')) as Layout[];
const ANGLES = [0, 90, 180, 270] as const;

async function ocr(page: number): Promise<void> {
  if (ANGLES.every((a) => existsSync(join(dir, `o${page}-${a}.tsv`)))) return;
  const grey = join(dir, `g${page}`);
  await run('pdftoppm', ['-r', '450', '-gray', '-png', '-singlefile', '-f', String(page), '-l', String(page), `${ASSETS}yaesu_ftdx5000_sm.pdf`, grey]);
  for (const a of ANGLES) {
    await run('magick', [`${grey}.png`, '-threshold', '30%', '-rotate', String(a), `${grey}-${a}.png`]);
    await run('tesseract', [`${grey}-${a}.png`, join(dir, `o${page}-${a}`), '--psm', '11', '-c', 'tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', 'tsv'], { env: { ...process.env, OMP_THREAD_LIMIT: '1' } });
  }
}

/** References read on a page, with the centre of each as fractions of the unrotated page. */
function read(page: number): Map<string, [number, number][]> {
  const found = new Map<string, [number, number][]>();
  for (const a of ANGLES) {
    const rows = readFileSync(join(dir, `o${page}-${a}.tsv`), 'utf8').split('\n').map((l) => l.split('\t'));
    const [W, H] = [Number(rows[1]?.[8]), Number(rows[1]?.[9])]; // the level-1 row is the whole image
    for (const r of rows.slice(1)) {
      const ref = /^(?:RL|FB|TP|JP|XF|VR|C|R|Q|D|L|J|T|S|X)\d{4}$/.exec(r[11] ?? '')?.[0];
      if (!ref) continue;
      const x = (Number(r[6]) + Number(r[8]) / 2) / W, y = (Number(r[7]) + Number(r[9]) / 2) / H;
      // Undo the clockwise rotation.
      found.set(ref, [...(found.get(ref) ?? []), a === 0 ? [x, y] : a === 90 ? [y, 1 - x] : a === 180 ? [1 - x, 1 - y] : [1 - y, x]]);
    }
  }
  return found;
}

const gridded = layouts.filter((l) => l.grid);
const queue = [...gridded];
await Promise.all(Array.from({ length: 8 }, async () => { for (let l = queue.shift(); l; l = queue.shift()) await ocr(l.page); }));

let failed = false;
for (const l of gridded) {
  const g = l.grid!;
  const parts = (JSON.parse(readFileSync(join(content, 'parts', `${l.unit}.json`), 'utf8')) as { parts: Part[] }).parts
    .filter((p) => p.side === l.sides[0] && p.grid && lotsOverlap(p.lot, l.lots));
  const found = read(l.page);
  const rows = new Map<string, Part[]>();
  for (const p of parts) if (squareOf(l, p)) rows.set(p.ref, [...(rows.get(p.ref) ?? []), p]);
  // Some pages carry pin-out drawings beside the board: only reads on the board itself count.
  const squaresOfBoard = parts.map((p) => squareOf(l, p)).filter((r) => r !== undefined);
  const board = { left: Math.min(...squaresOfBoard.map((r) => r.left)), right: Math.max(...squaresOfBoard.map((r) => r.left + r.width)) };
  let seen = 0, exact = 0, near = 0;
  for (const [ref, mine] of rows) {
    const at = (found.get(ref) ?? []).filter(([x]) => x >= board.left && x <= board.right);
    if (!at.length) continue;
    seen++;
    // Distance from a label to the square, in squares. A label may sit just over a line from its part.
    const off = Math.min(...at.flatMap(([x, y]) => mine.map((p) => {
      const r = squareOf(l, p)!;
      return Math.max((r.left - x) / Math.abs(g.w), (x - r.left - r.width) / Math.abs(g.w), (r.top - y) / Math.abs(g.h), (y - r.top - r.height) / Math.abs(g.h), 0);
    })));
    if (off <= 0.2) exact++;
    if (off <= 1) near++;
  }
  const pc = (n: number) => Math.round((100 * n) / (seen || 1));
  // Too few reads to judge (tiny lettering): those drawings are checked by eye. Otherwise nearly every part must be in
  // or next to its square.
  const verdict = seen < 5 ? '   too few reads: check by eye' : pc(near) < 90 || pc(exact) < 70 ? '   <-- CHECK' : '';
  if (verdict.includes('<--')) failed = true;
  console.log(`p.${l.page} ${l.unit} side ${l.sides[0]}: ${seen} of ${rows.size} parts read; ${pc(exact)}% in their square, ${pc(near)}% within one${verdict}`);
}
process.exit(failed ? 1 : 0);
