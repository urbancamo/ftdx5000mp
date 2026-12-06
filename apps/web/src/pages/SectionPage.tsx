import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { infoBySlug, loadSection, OUTLINE, shortTitle, slugOf, type ManualSection } from "@ftdx5000/manual/outline";
import { BlockView } from "../manual/Blocks";
import { MANUAL_SOURCE, pageRange } from "../manual/citation";
import { NotFoundPage } from "./NotFoundPage";

/** The section's content, loaded on demand; undefined while loading. */
function useSection(slug: string): ManualSection | undefined {
  const [loaded, setLoaded] = useState<{ slug: string; section: ManualSection | undefined }>();
  useEffect(() => {
    let live = true;
    void loadSection(slug).then((section) => { if (live) setLoaded({ slug, section }); });
    return () => { live = false; };
  }, [slug]);
  return loaded?.slug === slug ? loaded.section : undefined;
}

export function SectionPage() {
  const { slug = "" } = useParams();
  const { hash } = useLocation();
  const info = infoBySlug(slug);
  const section = useSection(slug);

  useEffect(() => {
    if (info) document.title = `${shortTitle(info)} · FTDX5000 Manual`;
  }, [info]);
  useEffect(() => {
    if (!section) return;
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [section, hash]);

  if (!info) return <NotFoundPage />;
  const i = OUTLINE.indexOf(info);
  const prev = OUTLINE[i - 1], next = OUTLINE[i + 1];

  return (
    <article className="prose section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Manual</Link>
        {info.path.map((p) => <span key={p}> › {p}</span>)}
      </nav>
      <h1>{shortTitle(info)}</h1>
      <p className="meta">
        Printed {pageRange(info.pages)} of the operating manual
        {!info.reviewed && <span className="badge" title="Converted automatically and checked against the PDF text; not yet reviewed by a person.">not yet reviewed</span>}
      </p>
      {section ? section.blocks.map((b, j) => <BlockView key={j} block={b} />) : <p className="muted" aria-busy="true">Loading…</p>}
      <footer className="attribution">
        <p>
          Source: <a href={info.attribution.author.url} rel="noopener">{info.attribution.author.name}</a>, {MANUAL_SOURCE}, {pageRange(info.pages)}.
        </p>
      </footer>
      <nav className="pager" aria-label="Previous and next sections">
        {prev ? <Link to={`/manual/${slugOf(prev)}`} rel="prev">← {shortTitle(prev)}</Link> : <span />}
        {next ? <Link to={`/manual/${slugOf(next)}`} rel="next">{shortTitle(next)} →</Link> : <span />}
      </nav>
    </article>
  );
}
