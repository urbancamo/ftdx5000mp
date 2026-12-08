import { Fragment, useEffect } from "react";
import { Link, Navigate, useLocation, useParams } from "react-router";
import type { Block } from "@ftdx5000/corpus";
import { citationTitle, infoById, outlineOf, publicationById, shortTitle } from "@ftdx5000/library/outline";
import { BlockView } from "../library/Blocks";
import { CommunityNotes } from "../library/CommunityNotes";
import { pageRange } from "../library/citation";
import { linksOfBlock, useSectionLinks } from "../library/useLinks";
import { useReadingPosition } from "../library/useReadingPosition";
import { useSection } from "../library/useSection";
import { NotFoundPage } from "./NotFoundPage";

export function SectionPage() {
  const { pub: pubId = "", slug = "" } = useParams();
  const pub = publicationById(pubId);
  const info = infoById(`${pubId}/${slug}`);
  const section = useSection(`${pubId}/${slug}`);
  const links = useSectionLinks(`${pubId}/${slug}`);

  useEffect(() => {
    if (info && pub) document.title = `${shortTitle(info)} · ${pub.shortTitle}`;
  }, [info, pub]);
  useReadingPosition(section !== undefined);

  if (!info || !pub) return <NotFoundPage />;
  const outline = outlineOf(pub.id);
  const i = outline.indexOf(info);
  const prev = outline[i - 1], next = outline[i + 1];
  const base = `/library/${pub.id}/`;

  return (
    <article className="prose section">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/library">Library</Link> › <Link to={`/library/${pub.id}`}>{pub.shortTitle}</Link>
        {info.path.map((p) => <span key={p}> › {p}</span>)}
      </nav>
      <h1>{shortTitle(info)}</h1>
      <p className="meta">
        Printed {pageRange(info.pages)} of the {pub.title}
        {!info.reviewed && <span className="badge" title="Converted automatically and checked against the PDF text; not yet reviewed by a person.">not yet reviewed</span>}
      </p>
      {info.defersTo && (
        // The site's note, not part of the printed text.
        <p className="note defers">
          Where this differs from <Link to={info.defersTo.url}>{info.defersTo.title}</Link>, go by that: it takes precedence over this section.
        </p>
      )}
      {section ? section.blocks.map((b, j) => (
        <Fragment key={j}>
          {b.page !== undefined && b.page !== section.blocks[j - 1]?.page && <span id={`page-${b.page}`} className="page-start" />}
          <BlockView block={b} base={base} links={linksOfBlock(links, j)} id={tableId(section.blocks, j)} box={b.type === "figure" ? section.figures[b.src]?.box : undefined} />
        </Fragment>
      )) : <p className="muted" aria-busy="true">Loading…</p>}
      <CommunityNotes sectionId={info.id} />
      <footer className="attribution">
        <p>
          Source: <a href={info.attribution.author.url} rel="noopener">{info.attribution.author.name}</a>, {citationTitle(pub)}, {pageRange(info.pages)}.
        </p>
      </footer>
      <nav className="pager" aria-label="Previous and next sections">
        {prev ? <Link to={prev.attribution.url} rel="prev">← {shortTitle(prev)}</Link> : <span />}
        {next ? <Link to={next.attribution.url} rel="next">{shortTitle(next)} →</Link> : <span />}
      </nav>
    </article>
  );
}

/** The first table on each printed page can be linked to as `#table-p<page>`. */
function tableId(blocks: Block[], j: number): string | undefined {
  const b = blocks[j]!;
  if (b.type !== "table" || b.page === undefined) return undefined;
  return blocks.findIndex((x) => x.type === "table" && x.page === b.page) === j ? `table-p${b.page}` : undefined;
}

/** Old links (`/manual/<slug>`, before the library) go to the operating manual's section, keeping the anchor. */
export function LegacyManualRedirect() {
  const { slug = "" } = useParams();
  const { hash } = useLocation();
  return <Navigate to={`/library/operating-manual/${slug}${hash}`} replace />;
}
