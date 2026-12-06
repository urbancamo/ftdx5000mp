import { useEffect } from "react";
import { Link, useLocation, useParams } from "react-router";
import { MANUAL, sectionBySlug, slugOf } from "@ftdx5000/manual";
import { BlockView } from "../manual/Blocks";
import { MANUAL_SOURCE, pageRange } from "../manual/citation";
import { NotFoundPage } from "./NotFoundPage";

const title = (t: string) => t.replace(/^FTDX5000 Operating Manual — /, "");

export function SectionPage() {
  const { slug = "" } = useParams();
  const { hash } = useLocation();
  const section = sectionBySlug(slug);

  useEffect(() => {
    if (!section) return;
    document.title = `${title(section.attribution.title)} · FTDX5000 Manual`;
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [section, hash]);

  if (!section) return <NotFoundPage />;
  const i = MANUAL.indexOf(section);
  const prev = MANUAL[i - 1], next = MANUAL[i + 1];

  return (
    <article className="prose section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Manual</Link>
        {section.path.map((p) => <span key={p}> › {p}</span>)}
      </nav>
      <h1>{title(section.attribution.title)}</h1>
      <p className="meta">
        Printed {pageRange(section.pages)} of the operating manual
        {!section.reviewed && <span className="badge" title="Converted automatically and checked against the PDF text; not yet reviewed by a person.">not yet reviewed</span>}
      </p>
      {section.blocks.map((b, j) => <BlockView key={j} block={b} />)}
      <footer className="attribution">
        <p>
          Source: <a href={section.attribution.author.url} rel="noopener">{section.attribution.author.name}</a>, {MANUAL_SOURCE}, {pageRange(section.pages)}.
        </p>
      </footer>
      <nav className="pager" aria-label="Previous and next sections">
        {prev ? <Link to={`/manual/${slugOf(prev)}`} rel="prev">← {title(prev.attribution.title)}</Link> : <span />}
        {next ? <Link to={`/manual/${slugOf(next)}`} rel="next">{title(next.attribution.title)} →</Link> : <span />}
      </nav>
    </article>
  );
}
