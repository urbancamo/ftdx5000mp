import type { ReactNode } from "react";
import { linkText, parseInline, type Inline as InlineText, type InlineNode, type LinkSpan } from "@ftdx5000/corpus";
import { RefLink } from "./RefLink";

/** Render the restricted inline markup as React elements. Text is never treated as HTML. */
export function Inline({ text, links }: { text: InlineText; links?: LinkSpan[] }) {
  // A span is drawn only where it still reads as it did when it was recorded; otherwise the words stay plain.
  const plain = links?.length ? linkText(text) : "";
  const spans = (links ?? []).filter((s) => plain.slice(s.start, s.end) === s.text).sort((a, b) => a.start - b.start);
  return <>{render(parseInline(text), spans, { at: 0 })}</>;
}

/** `position.at` counts the characters passed, in `linkText` coordinates, as the tree is walked in reading order. */
function render(nodes: InlineNode[], spans: LinkSpan[], position: { at: number }): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.kind) {
      case "text": {
        const from = position.at;
        position.at += n.text.length;
        return <TextRun key={i} text={n.text} from={from} spans={spans} />;
      }
      case "br": position.at += 1; return <br key={i} />;
      case "code": {
        const from = position.at;
        position.at += n.text.length;
        const icon = <kbd key={i} className="icon" title="Display indication">{n.text}</kbd>;
        // A display icon is linked whole or not at all.
        const span = spans.find((s) => s.start === from && s.end === position.at);
        return span ? <RefLink key={i} span={span}>{icon}</RefLink> : icon;
      }
      case "strong": return <strong key={i}>{render(n.children, spans, position)}</strong>;
      case "em": return <em key={i}>{render(n.children, spans, position)}</em>;
    }
  });
}

function TextRun({ text, from, spans }: { text: string; from: number; spans: LinkSpan[] }) {
  const out: ReactNode[] = [];
  let done = 0;
  for (const s of spans) {
    const start = s.start - from, end = s.end - from;
    if (start < done || end > text.length) continue;
    out.push(text.slice(done, start), <RefLink key={s.start} span={s}>{text.slice(start, end)}</RefLink>);
    done = end;
  }
  out.push(text.slice(done));
  return <>{out}</>;
}
