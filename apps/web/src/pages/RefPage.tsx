import { useEffect } from "react";
import { Link, useParams } from "react-router";
import type { Place, RefEntry } from "@ftdx5000/corpus";
import { citationTitle, infoById, publicationById, shortTitle } from "@ftdx5000/library/outline";
import { BlockView } from "../library/Blocks";
import { pageRange } from "../library/citation";
import { excerpt } from "../library/excerpt";
import { bareName, labelsOf } from "../library/refLabels";
import { useRefEntry } from "../library/useLinks";
import { useSection } from "../library/useSection";
import { NotFoundPage } from "./NotFoundPage";

const href = (p: Place) => `/library/${p.section}${p.anchor ? `#${p.anchor}` : ""}`;

/** Everything the library holds about one linked thing. The headings are the site's; every word under them is cited. */
export function RefPage() {
  const { category = "", id = "" } = useParams();
  const found = useRefEntry(`${category}/${id}`);
  const entry = found === "failed" ? undefined : found;
  const title = entry ? `${labelsOf(entry.category).noun} ${entry.id}: ${bareName(entry)}` : "";

  useEffect(() => { if (title) document.title = title; }, [title]);
  useEffect(() => { window.scrollTo(0, 0); }, [category, id]);

  if (found === "failed") {
    return (
      <article className="prose">
        <h1>Couldn’t load this page</h1>
        <p>The details could not be fetched. Check your connection and <a href="">reload the page</a>.</p>
      </article>
    );
  }
  if (entry === null) return <NotFoundPage />;
  if (!entry) return <article className="prose"><p className="muted" aria-busy="true">Loading…</p></article>;
  return (
    <article className="prose ref-page">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/library">Library</Link> › {labelsOf(entry.category).noun}</nav>
      <h1>{title}</h1>
      <FromTheManual entry={entry} />
      {entry.facts.length > 0 && (
        <section>
          <h2>{labelsOf(entry.category).factsHeading}</h2>
          <dl className="facts">
            {entry.facts.map((f) => <div key={`${f.label} ${f.value}`}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
          </dl>
          <Citation at={entry.facts[0]!.at} />
        </section>
      )}
      {entry.mentions.length > 0 && (
        <section className="mentions">
          <h2>Mentioned in</h2>
          <ul>
            {entry.mentions.map((m) => {
              const info = infoById(m.section);
              return (
                <li key={`${m.section}#${m.anchor}`}>
                  <Link to={href(m)}>{info ? shortTitle(info) : m.section}{m.heading ? ` › ${m.heading}` : ""}</Link>
                  {m.page !== undefined && <span className="muted">, {pageRange([m.page])}</span>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </article>
  );
}

function FromTheManual({ entry }: { entry: RefEntry }) {
  const section = useSection(entry.home.section);
  const base = `/library/${entry.home.section.split("/")[0]}/`;
  return (
    <section>
      <h2>From the manual</h2>
      {section
        ? excerpt(section.blocks, entry.home.anchor, 20).map((b, i) => <BlockView key={i} block={b} base={base} />)
        : <p className="muted" aria-busy="true">Loading…</p>}
      <Citation at={entry.home} />
    </section>
  );
}

/** Who said it and where, linked to the place itself. */
function Citation({ at }: { at: Place }) {
  const pub = publicationById(at.section.split("/")[0]!);
  if (!pub) return null;
  return (
    <p className="citation">
      <Link to={href(at)}>
        {pub.publisher.name}, {citationTitle(pub)}{at.page !== undefined && `, ${pageRange([at.page])}`}
      </Link>
    </p>
  );
}
