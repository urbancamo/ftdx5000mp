// A local review page for the pilot: each thread with its triage, its summary (citations linked to the posts on
// groups.io and to library sections) and its cleaned posts, plus controls to label it. Labels are kept in the
// browser (localStorage) and exported as JSON for scoring. Usage: node src/review.ts → work/review.html
import { readFileSync, writeFileSync } from 'node:fs';
import { WORK } from './fetch.ts';
import type { PilotResult } from './pilot.ts';
import { KINDS, OUTCOMES } from './triage.ts';
import { credit } from './thread.ts';

const SITE = 'https://ftdx5000mp.vercel.app';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** The summary's own markup: **bold** only, and line breaks. */
const fmt = (s: string) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');

function threadHtml(r: PilotResult, n: number): string {
  const t = r.thread, tr = r.triage;
  const byNum = new Map(t.posts.map((p) => [p.msgNum, p]));
  const summary = r.summary ? r.summary.segments.map((s) => fmt(s.text) + s.cites.map((c) => c.kind === 'post'
    ? `<sup><a href="${esc(byNum.get(c.msgNum)?.url ?? '#')}" title="${esc(byNum.get(c.msgNum) ? credit(byNum.get(c.msgNum)!) : '')}" target="_blank">#${c.msgNum}</a></sup>`
    : `<sup><a class="lib" href="${SITE}/library/${esc(c.id)}" target="_blank">manual</a></sup>`).join('')).join('') : '';
  const opts = (name: string, values: readonly string[]) => values.map((v) => `<label><input type="radio" name="${name}-${t.topicId}" value="${v}"> ${v}</label>`).join(' ');
  return `<section class="thread ${tr?.relevant ? 'kept' : 'dropped'}" data-id="${t.topicId}" data-relevant="${tr?.relevant ?? ''}">
  <h2>${n}. <a href="${esc(t.url)}" target="_blank">${esc(t.subject)}</a> <small>${t.created.slice(0, 10)} · ${t.posts.length} posts</small></h2>
  <p class="triage">${tr ? `<b>${tr.relevant ? 'KEEP' : 'DROP'}</b> · ${tr.kind} · ${tr.outcome} · agreeing ${tr.agreeing}${tr.tags.length ? ` · ${tr.tags.map(esc).join(', ')}` : ''}<br><i>${esc(tr.reason)}</i>${tr.caveats.length ? `<br>Caveats: ${tr.caveats.map(esc).join('; ')}` : ''}${tr.relatesTo.length ? `<br>Relates to: ${tr.relatesTo.map((id) => `<a href="${SITE}/library/${esc(id)}" target="_blank">${esc(id)}</a>`).join(', ')}` : ''}` : `<b>ERROR</b> ${esc(r.error ?? '')}`}</p>
  ${summary ? `<div class="summary">${summary}</div>` : ''}
  <details><summary>Posts</summary>${t.posts.map((p) => `<div class="post"><a href="${esc(p.url)}" target="_blank">#${p.msgNum}</a> <b>${esc(credit(p))}</b> ${p.created.slice(0, 10)}${p.likes ? ` · ${p.likes}♥` : ''}<pre>${esc(p.text)}</pre></div>`).join('')}</details>
  <div class="label">Your label: ${opts('keep', ['keep', 'drop'])} | kind: <select name="kind-${t.topicId}"><option value=""></option>${KINDS.map((k) => `<option>${k}</option>`).join('')}</select>
   | outcome: <select name="outcome-${t.topicId}"><option value=""></option>${OUTCOMES.map((k) => `<option>${k}</option>`).join('')}</select>
   | summary: ${opts('summary', ['good', 'wrong', 'n/a'])} <input name="note-${t.topicId}" placeholder="note" size="30"></div>
</section>`;
}

// node src/review.ts [results file, default work/pilot.json] [output, default work/review.html]
const input = process.argv[2] ?? `${WORK}pilot.json`;
const output = process.argv[3] ?? `${WORK}review.html`;
const results = Object.values(JSON.parse(readFileSync(input, 'utf8')) as Record<string, PilotResult>)
  .sort((a, b) => a.thread.created.localeCompare(b.thread.created));
const kept = results.filter((r) => r.triage?.relevant).length;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>groups.io pilot review</title>
<style>
body{font:15px/1.5 system-ui,sans-serif;max-width:60rem;margin:1rem auto;padding:0 1rem;color:#1d1f22}
.thread{border:1px solid #ddd;border-left:5px solid #999;border-radius:6px;padding:.6rem 1rem;margin:1rem 0}
.thread.kept{border-left-color:#2f7d4f}.thread.dropped{border-left-color:#b3261e;opacity:.85}
h2{font-size:1.05rem;margin:.2rem 0}small{color:#666;font-weight:400}.triage{font-size:.9rem;color:#333}
.summary{background:#f6f5f0;padding:.5rem .8rem;border-radius:4px}sup a{text-decoration:none;font-size:.75rem}a.lib{color:#a4520b}
pre{white-space:pre-wrap;font:13px/1.45 ui-monospace,monospace;background:#fafafa;padding:.4rem;margin:.2rem 0 .6rem}
.label{margin-top:.5rem;padding-top:.4rem;border-top:1px dashed #ccc;font-size:.88rem}
header{position:sticky;top:0;background:#fff;padding:.5rem 0;border-bottom:1px solid #ddd;z-index:1}
</style>
<header><b>groups.io pilot</b> — ${results.length} threads, ${kept} kept by triage. Labelled: <span id="count">0</span>.
 Show: <select id="show"><option value="all">all</option><option value="true">kept</option><option value="false">dropped</option></select>
 <button id="export">Export labels (JSON)</button></header>
${results.map(threadHtml).join('\n')}
<script>
const KEY='groupsio-pilot-labels';
const labels=JSON.parse(localStorage.getItem(KEY)||'{}');
const fields=['keep','kind','outcome','summary','note'];
function load(){for(const [id,l] of Object.entries(labels))for(const f of fields){const v=l[f];if(v==null)continue;
  const els=document.getElementsByName(f+'-'+id);for(const el of els){if(el.type==='radio')el.checked=el.value===v;else el.value=v;}}count();}
function count(){document.getElementById('count').textContent=Object.values(labels).filter(l=>l.keep).length;}
document.addEventListener('change',e=>{const m=/^(\\w+)-(\\d+)$/.exec(e.target.name||'');if(!m)return;
  (labels[m[2]]??={})[m[1]]=e.target.value;localStorage.setItem(KEY,JSON.stringify(labels));count();});
document.addEventListener('input',e=>{if((e.target.name||'').startsWith('note-')){const id=e.target.name.slice(5);(labels[id]??={}).note=e.target.value;localStorage.setItem(KEY,JSON.stringify(labels));}});
document.getElementById('show').onchange=e=>{for(const s of document.querySelectorAll('.thread'))s.hidden=e.target.value!=='all'&&s.dataset.relevant!==e.target.value;};
document.getElementById('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(labels,null,1)],{type:'application/json'}));a.download='groupsio-labels.json';a.click();};
load();
</script></html>`;
writeFileSync(output, html);
console.log(`wrote ${output} (${results.length} threads, ${kept} kept)`);
