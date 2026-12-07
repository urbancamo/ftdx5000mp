import type { Block, SectionLinks } from "@ftdx5000/corpus";
import { Link } from "react-router";
import { Inline } from "./Inline";

const NOTE_TONE: Record<string, string> = { tip: "note-tip", note: "note-note", caution: "note-caution", warning: "note-warning" };

/**
 * One block of a library section. Figure paths are relative to the publication's folder: `base` is `/library/<id>/`
 * (figures are synced there from packages/library/content/<id>/figures). `links` are this block's, by slot.
 */
export function BlockView({ block: b, base, links, id }: { block: Block; base: string; links?: SectionLinks; id?: string }) {
  const text = (slot: string, value: string) => <Inline text={value} links={links?.[slot]} />;
  switch (b.type) {
    case "heading": {
      const H = (`h${b.level}` as "h2" | "h3" | "h4");
      return (
        <H id={b.id} className="heading">
          <Inline text={b.text} />
          <Link to={`#${b.id}`} className="anchor" aria-label="Link to this heading">#</Link>
        </H>
      );
    }
    case "p":
      return <p>{text("text", b.text)}</p>;
    case "list": {
      const items = b.items.map((it, i) => <li key={i}>{text(`items.${i}`, it)}</li>);
      return b.ordered ? <ol start={b.start}>{items}</ol> : <ul>{items}</ul>;
    }
    case "note":
      return (
        <aside className={`note ${NOTE_TONE[b.tone] ?? ""}`}>
          {b.label && <div className="note-label">{b.label}</div>}
          {b.text && <p>{text("text", b.text)}</p>}
          {b.items && <ul>{b.items.map((it, i) => <li key={i}>{text(`items.${i}`, it)}</li>)}</ul>}
          {b.by && <p className="note-by">Added by <a href={b.by.url}>{b.by.author.name}</a>; not part of the printed text.</p>}
        </aside>
      );
    case "table":
      return (
        <div className="table-wrap" id={id}>
          <table>
            {b.caption && <caption>{text("caption", b.caption)}</caption>}
            {b.header.length > 0 && (
              <thead><tr>{b.header.map((h, i) => <th key={i} scope="col">{text(`header.${i}`, h)}</th>)}</tr></thead>
            )}
            <tbody>
              {b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{text(`rows.${i}.${j}`, c)}</td>)}</tr>)}
            </tbody>
          </table>
          {b.footnotes && <div className="footnotes">{b.footnotes.map((f, i) => <p key={i}>{text(`footnotes.${i}`, f)}</p>)}</div>}
        </div>
      );
    case "figure":
      return (
        <figure>
          <a href={`${base}${b.src}`} target="_blank" rel="noopener">
            <img src={`${base}${b.src}`} alt={b.alt} loading="lazy" />
          </a>
          {b.caption && <figcaption><Inline text={b.caption} /></figcaption>}
        </figure>
      );
    case "quote":
      return <blockquote>{text("text", b.text)}</blockquote>;
  }
}
