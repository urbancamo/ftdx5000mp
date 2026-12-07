// A local review page for the pilot: each thread with its triage, its summary (citations linked to the posts on
// groups.io and to library sections) and its cleaned posts, plus controls to label it. The controls start with
// triage's own answers; a thread counts as labelled only once the owner accepts or changes it, so unread defaults
// never score as agreement. Labels are kept in the browser (localStorage) and exported as JSON for scoring.
// Usage: node src/review.ts → work/review.html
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
  const opts = (name: string, values: readonly string[], chosen?: string) => values.map((v) => `<label><input type="radio" name="${name}-${t.topicId}" value="${v}"${v === chosen ? ' checked' : ''}> ${v}</label>`).join(' ');
  const select = (name: string, values: readonly string[], chosen?: string) => `<select name="${name}-${t.topicId}"><option value=""></option>${values.map((v) => `<option${v === chosen ? ' selected' : ''}>${v}</option>`).join('')}</select>`;
  return `<section class="thread ${tr?.relevant ? 'kept' : 'dropped'}" data-id="${t.topicId}" data-relevant="${tr?.relevant ?? ''}">
  <h2>${n}. <a href="${esc(t.url)}" target="_blank">${esc(t.subject)}</a> <small>${t.created.slice(0, 10)} · ${t.posts.length} posts</small></h2>
  <p class="triage">${tr ? `<b>${tr.relevant ? 'KEEP' : 'DROP'}</b> · ${tr.kind} · ${tr.outcome} · agreeing ${tr.agreeing}${tr.tags.length ? ` · ${tr.tags.map(esc).join(', ')}` : ''}<br><i>${esc(tr.reason)}</i>${tr.caveats.length ? `<br>Caveats: ${tr.caveats.map(esc).join('; ')}` : ''}${tr.relatesTo.length ? `<br>Relates to: ${tr.relatesTo.map((id) => `<a href="${SITE}/library/${esc(id)}" target="_blank">${esc(id)}</a>`).join(', ')}` : ''}` : `<b>ERROR</b> ${esc(r.error ?? '')}`}</p>
  ${summary ? `<div class="summary">${summary}</div>` : ''}
  <details><summary>Posts</summary>${t.posts.map((p) => `<div class="post"><a href="${esc(p.url)}" target="_blank">#${p.msgNum}</a> <b>${esc(credit(p))}</b> ${p.created.slice(0, 10)}${p.likes ? ` · ${p.likes}♥` : ''}<pre>${esc(p.text)}</pre></div>`).join('')}</details>
  <div class="label">${opts('keep', ['keep', 'drop'], tr && (tr.relevant ? 'keep' : 'drop'))} | kind: ${select('kind', KINDS, tr?.kind)}
   | outcome: ${select('outcome', OUTCOMES, tr?.outcome)}
   | summary: ${opts('summary', ['good', 'wrong', 'n/a'], r.summary ? 'good' : 'n/a')} <input name="note-${t.topicId}" placeholder="note" size="30">
   <button class="accept">Accept</button></div>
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
.thread.reviewed{background:#f1f7f2}.thread.current{outline:3px solid #2b62c4}.thread{scroll-margin-top:6rem}
.label{margin-top:.5rem;padding-top:.4rem;border-top:1px dashed #ccc;font-size:.88rem}
header{position:sticky;top:0;background:#fff;padding:.5rem 0;border-bottom:1px solid #ddd;z-index:1}
</style>
<header><b>groups.io pilot</b> — ${results.length} threads, ${kept} kept by triage. Reviewed: <span id="count"></span>.
 Show: <select id="show"><option value="all">all</option><option value="true">kept</option><option value="false">dropped</option><option value="todo">not yet reviewed</option></select>
 <button id="export">Export labels (JSON)</button><br>
 <small>Answers are triage's own until you accept or change them. Keys: <b>a</b> accept and go on · <b>x</b> flip keep/drop · <b>j</b>/<b>k</b> next/previous.</small></header>
${results.map(threadHtml).join('\n')}
<script>
const KEY='groupsio-pilot-labels';
const labels=JSON.parse(localStorage.getItem(KEY)||'{}');
const fields=['keep','kind','outcome','summary','note'];
const threads=[...document.querySelectorAll('.thread')];
const show=document.getElementById('show');
let current;
// What the thread's controls say now.
function read(s){const id=s.dataset.id,l={};for(const f of fields){const els=[...document.getElementsByName(f+'-'+id)];
  const v=els[0].type==='radio'?els.find(el=>el.checked)?.value:els[0].value;if(v)l[f]=v;}return l;}
function save(s){labels[s.dataset.id]=read(s);localStorage.setItem(KEY,JSON.stringify(labels));s.classList.add('reviewed');count();}
function count(){const part=side=>{const all=threads.filter(s=>s.dataset.relevant===side);return all.filter(s=>s.dataset.id in labels).length+'/'+all.length;};
  document.getElementById('count').textContent='dropped '+part('false')+', kept '+part('true');}
function load(){for(const s of threads){const l=labels[s.dataset.id];if(!l)continue;
  for(const f of fields){const v=l[f];if(v==null)continue;for(const el of document.getElementsByName(f+'-'+s.dataset.id)){if(el.type==='radio')el.checked=el.value===v;else el.value=v;}}
  s.classList.add('reviewed');}count();}
function focusThread(s){current?.classList.remove('current');current=s;s?.classList.add('current');s?.scrollIntoView();}
function step(d){const seen=threads.filter(s=>!s.hidden||s===current);const i=seen.indexOf(current);
  const next=seen[i<0?0:Math.max(0,Math.min(seen.length-1,i+d))];if(next&&!next.hidden)focusThread(next);}
document.addEventListener('change',e=>{const s=e.target.closest('.thread');if(s)save(s);});
document.addEventListener('input',e=>{if((e.target.name||'').startsWith('note-'))save(e.target.closest('.thread'));});
document.addEventListener('click',e=>{const s=e.target.closest('.thread');if(!s)return;
  current?.classList.remove('current');current=s;s.classList.add('current');if(e.target.classList.contains('accept'))save(s);});
document.addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches?.('select,input:not([type=radio])'))return;
  if(e.key==='j')step(1);else if(e.key==='k')step(-1);
  else if(!current||current.hidden)return;
  else if(e.key==='a'){save(current);step(1);if(show.value==='todo')filter();}
  else if(e.key==='x'){const keep=document.getElementsByName('keep-'+current.dataset.id);[...keep].find(el=>!el.checked).checked=true;save(current);}
  else return;e.preventDefault();});
function filter(){for(const s of threads)s.hidden=show.value==='todo'?s.dataset.id in labels:show.value!=='all'&&s.dataset.relevant!==show.value;}
show.onchange=()=>{filter();show.blur();focusThread(threads.find(s=>!s.hidden));};
document.getElementById('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(labels,null,1)],{type:'application/json'}));a.download='groupsio-labels.json';a.click();};
load();
</script></html>`;
writeFileSync(output, html);
console.log(`wrote ${output} (${results.length} threads, ${kept} kept)`);
