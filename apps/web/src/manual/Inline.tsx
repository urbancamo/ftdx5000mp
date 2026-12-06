import type { ReactNode } from "react";
import { parseInline, type Inline as InlineText, type InlineNode } from "@ftdx5000/corpus";

/** Render the restricted inline markup as React elements. Text is never treated as HTML. */
export function Inline({ text }: { text: InlineText }) {
  return <>{render(parseInline(text))}</>;
}

function render(nodes: InlineNode[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.kind) {
      case "text": return n.text;
      case "br": return <br key={i} />;
      case "code": return <kbd key={i} className="icon" title="Display indication">{n.text}</kbd>;
      case "strong": return <strong key={i}>{render(n.children)}</strong>;
      case "em": return <em key={i}>{render(n.children)}</em>;
    }
  });
}
