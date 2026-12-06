// A local review page: each converted section rendered from its blocks, beside the original PDF pages.
// Writes work/preview/index.html (local only: the manual is Yaesu's copyright, so this is not published).
// Usage: node src/preview.ts [publication]   (run extract first, so work/<publication>/pages/*.png exist)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Block, Inline } from '@ftdx5000/corpus';
import { WORK } from './pdf.ts';
import { contentDir, loadSection, sectionSlugs } from './content.ts';
import { select } from './publications.ts';
import { shortTitle } from '@ftdx5000/library';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = (t: Inline) => esc(t)
  .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*(.+?)\*/g, '<em>$1</em>')
  .replace(/`(.+?)`/g, '<code class="icon">$1</code>')
  .replace(/\n/g, '<br>');

const { pub } = select(process.argv.slice(2).slice(0, 1))[0]!;
const out = join(WORK, pub.id, 'preview');
const img = (src: string) => relative(out, join(contentDir(pub.id), src));
const flag = (b: Block) => (b.transcribed ? ' <span class="flag">transcribed</span>' : '');

function block(b: Block): string {
  switch (b.type) {
    case 'heading': return `<h${b.level} id="${esc(b.id)}">${inline(b.text)}${flag(b)}</h${b.level}>`;
    case 'p': return `<p>${inline(b.text)}</p>`;
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul';
      return `<${tag}${b.start ? ` start="${b.start}"` : ''}>${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${tag}>`;
    }
    case 'note': return `<aside class="note ${b.tone}">${b.label ? `<b>${esc(b.label)}:</b> ` : ''}${b.text ? inline(b.text) : ''}${flag(b)}${b.items ? `<ul>${b.items.map((i) => `<li>${inline(i)}</li>`).join('')}</ul>` : ''}</aside>`;
    case 'table': return `<table>${b.caption ? `<caption>${inline(b.caption)}${flag(b)}</caption>` : ''}${b.header.length ? `<thead><tr>${b.header.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead>` : ''}<tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>${b.footnotes ? `<div class="fn">${b.footnotes.map(inline).join('<br>')}</div>` : ''}`;
    case 'figure': return `<figure><img src="${esc(img(b.src))}" alt="${esc(b.alt)}">${b.caption ? `<figcaption>${inline(b.caption)}</figcaption>` : ''}<details><summary>alt text</summary>${esc(b.alt)}</details></figure>`;
    case 'quote': return `<blockquote>${inline(b.text)}</blockquote>`;
  }
}

mkdirSync(out, { recursive: true });
const sections = sectionSlugs(pub.id).map((slug) => loadSection(pub.id, slug));
const body = sections.map((s) => `
<section>
  <h1>${esc(shortTitle(s))} <small>pp. ${s.pages.join(', ')} · ${s.reviewed ? 'reviewed' : 'not reviewed'}</small></h1>
  <div class="cols">
    <article>${s.blocks.map(block).join('\n')}</article>
    <div class="pdf">${s.pages.map((p) => `<img src="../pages/p${String(p).padStart(3, '0')}.png" alt="PDF page ${p}">`).join('')}</div>
  </div>
</section>`).join('\n');

writeFileSync(join(out, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Conversion preview: ${esc(pub.id)}</title>
<style>
body{font:15px/1.5 system-ui,sans-serif;margin:0;color:#1a1a1a;background:#fafafa}
section{padding:24px;border-bottom:4px solid #ddd}
h1{font-size:20px}h1 small{font-weight:400;color:#666;font-size:13px}
.cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:24px;align-items:start}
article{background:#fff;padding:16px 24px;border:1px solid #ddd;border-radius:6px;max-width:760px}
.pdf{position:sticky;top:0;max-height:100vh;overflow:auto}.pdf img{width:100%;border:1px solid #ccc;margin-bottom:8px}
figure{margin:16px 0}figure img{max-width:100%;border:1px solid #eee}figcaption{font-size:13px;color:#555}
details{font-size:12px;color:#666}
.note{border-left:4px solid #888;background:#f3f3f3;padding:8px 12px;margin:12px 0}
.note.tip{border-color:#2a7}.note.caution{border-color:#d80}.note.warning{border-color:#c22}
code.icon{background:#222;color:#fff;padding:0 4px;border-radius:3px;font-size:12px}
table{border-collapse:collapse;font-size:13px;margin:12px 0}td,th{border:1px solid #ccc;padding:3px 6px;vertical-align:top;text-align:left}
caption{text-align:left;font-weight:600}.fn{font-size:12px;color:#555}
.flag{font-size:11px;background:#fde68a;color:#7a5200;padding:1px 5px;border-radius:3px;font-weight:400}
</style>
<body>${body}</body>`);
console.log(`wrote ${join(out, 'index.html')}`);
