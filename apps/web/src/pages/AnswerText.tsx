import type { ReactNode } from "react";
import { parseInline, type InlineNode } from "@ftdx5000/corpus";
import type { AnswerSegment } from "../../convex/askCore";

// Claude writes answers in Markdown. This renders the subset it uses (headings, bullet and numbered lists, simple
// tables, paragraphs, **bold**, *italic*, `code`) as React elements; text is never treated as HTML. Citations arrive
// as separate segments, so each is marked in the text first and turned into a footnote link where it falls.

const OPEN = "\u0001", CLOSE = "\u0002";
const MARK = new RegExp(`${OPEN}(\\d+)${CLOSE}`, "g");

type MdBlock =
  | { kind: "heading"; level: number; text: string }
  | { kind: "list"; ordered: boolean; start: number; items: string[] }
  | { kind: "table"; rows: string[][] }
  | { kind: "p"; lines: string[] };

/** The answer's text with each citation marked where it applies. */
export function markCitations(segments: AnswerSegment[]): string {
  return segments.map((s) => s.text + s.cites.map((n) => `${OPEN}${n}${CLOSE}`).join("")).join("");
}

export function parseBlocks(md: string): MdBlock[] {
  const blocks: MdBlock[] = [];
  const last = () => blocks.at(-1);
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd();
    const bare = line.replace(MARK, "").trim();
    if (!bare && !line.trim()) { blocks.push({ kind: "p", lines: [] }); continue; }
    let m: RegExpExecArray | null;
    if ((m = /^\s*(#{1,6})\s+(.*)$/.exec(line))) { blocks.push({ kind: "heading", level: m[1]!.length, text: m[2]! }); continue; }
    if (/^\s*\|.*\|\s*$/.test(line)) {
      if (/^\s*\|[\s:|-]+\|\s*$/.test(line)) continue; // header separator row
      const cells = line.trim().slice(1, -1).split("|").map((c) => c.trim());
      const t = last();
      if (t?.kind === "table") t.rows.push(cells); else blocks.push({ kind: "table", rows: [cells] });
      continue;
    }
    if ((m = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(line))) {
      const ordered = m[1] !== undefined;
      const l = last();
      if (l?.kind === "list" && l.ordered === ordered) l.items.push(m[2]!);
      else blocks.push({ kind: "list", ordered, start: ordered ? Number(m[1]) : 1, items: [m[2]!] });
      continue;
    }
    const l = last();
    // A line that continues a list item (indented) stays with it; anything else continues or starts a paragraph.
    if (l?.kind === "list" && /^\s{2,}\S/.test(raw)) { l.items[l.items.length - 1] += ` ${line.trim()}`; continue; }
    if (l?.kind === "p" && l.lines.length) l.lines.push(line);
    else blocks.push({ kind: "p", lines: [line] });
  }
  return blocks.filter((b) => b.kind !== "p" || b.lines.some((x) => x.trim()));
}

function cite(n: number, key: string) {
  return <sup key={key}><a href={`#source-${n + 1}`} className="cite">[{n + 1}]</a></sup>;
}

function withCites(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  let at = 0, i = 0;
  for (const m of text.matchAll(MARK)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push(cite(Number(m[1]), `${key}-c${i++}`));
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push(text.slice(at));
  return out;
}

function inline(nodes: InlineNode[], key: string): ReactNode[] {
  return nodes.flatMap((n, i): ReactNode[] => {
    const k = `${key}-${i}`;
    switch (n.kind) {
      case "text": return withCites(n.text, k);
      case "br": return [<br key={k} />];
      case "code": return [<code key={k}>{n.text.replace(MARK, "")}</code>];
      case "strong": return [<strong key={k}>{inline(n.children, k)}</strong>];
      case "em": return [<em key={k}>{inline(n.children, k)}</em>];
    }
  });
}

const md = (text: string, key: string) => inline(parseInline(text), key);

export function AnswerText({ segments }: { segments: AnswerSegment[] }) {
  return (
    <div className="answer-text">
      {parseBlocks(markCitations(segments)).map((b, i) => {
        const k = `b${i}`;
        switch (b.kind) {
          case "heading": return <h3 key={k}>{md(b.text, k)}</h3>;
          case "p": return <p key={k}>{md(b.lines.join("\n"), k)}</p>;
          case "list": {
            const items = b.items.map((it, j) => <li key={j}>{md(it, `${k}-${j}`)}</li>);
            return b.ordered ? <ol key={k} start={b.start}>{items}</ol> : <ul key={k}>{items}</ul>;
          }
          case "table": {
            const [head, ...rows] = b.rows;
            return (
              <div key={k} className="table-wrap">
                <table>
                  <thead><tr>{head!.map((c, j) => <th key={j} scope="col">{md(c, `${k}-h${j}`)}</th>)}</tr></thead>
                  <tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, x) => <td key={x}>{md(c, `${k}-${j}-${x}`)}</td>)}</tr>)}</tbody>
                </table>
              </div>
            );
          }
        }
      })}
    </div>
  );
}
