import { useEffect } from "react";
import { Link, useParams } from "react-router";
import type { Place } from "@ftdx5000/corpus";
import { citationTitle, infoById, publicationById, shortTitle } from "@ftdx5000/library/outline";
import { BlockView } from "../library/Blocks";
import { pageRange } from "../library/citation";
import { excerpt } from "../library/excerpt";
import { factGroups, labelsOf, pageTitle } from "../library/refLabels";
import { useRefEntry } from "../library/useLinks";
import { useSection } from "../library/useSection";
import { NotFoundPage } from "./NotFoundPage";

const href = (p: Place) => `/library/${p.section}${p.anchor ? `#${p.anchor}` : ""}`;

/** Everything the library holds about one linked thing. The headings are the site's; every word under them is cited. */
export function RefPage() {
  const { category = "", id = "" } = useParams();
  const found = useRefEntry(`${category}/${id}`);
  const entry = found === "failed" ? undefined : found;
  const title = entry ? pageTitle(entry) : "";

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
      <section>
        <h2>From the manual</h2>
        {/* A description with no heading of its own is a whole section: quote its opening only. */}
        {[entry.home, ...(entry.also ?? [])].map((at, i) => (
          <Description key={`${at.section}#${at.anchor}`} at={at} max={at.anchor === null ? 6 : i ? 10 : 20} />
        ))}
      </section>
      {factGroups(entry).map((group) => (
        <section key={group.heading}>
          <h2>{group.heading}</h2>
          <dl className="facts">
            {group.facts.map((f) => (
              <div key={`${f.label} ${f.value}`}><dt>{f.label === group.heading ? "Command" : f.label}</dt><dd>{f.value}</dd></div>
            ))}
          </dl>
          {[...new Map(group.facts.map((f) => [`${f.at.section}#${f.at.anchor}`, f.at])).values()]
            .map((at) => <Citation key={`${at.section}#${at.anchor}`} at={at} />)}
        </section>
      ))}
      {entry.mentions.length > 0 && (
        <section className="mentions">
          <h2>Mentioned in</h2>
          <ul>
            {entry.mentions.map((m) => {
              const info = infoById(m.section);
              // Page numbers are each manual's own, so a mention in another one says which.
              const publication = m.section.split("/")[0]!;
              const other = publication === entry.home.section.split("/")[0] ? undefined : publicationById(publication);
              return (
                <li key={`${m.section}#${m.anchor}`}>
                  <Link to={href(m)}>{info ? shortTitle(info) : m.section}{m.heading ? ` › ${m.heading}` : ""}</Link>
                  <span className="muted">{other && `, ${other.shortTitle}`}{m.page !== undefined && `, ${pageRange([m.page])}`}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </article>
  );
}

/** One place the manual describes the thing: the words, then where they are. */
function Description({ at, max }: { at: Place; max: number }) {
  const section = useSection(at.section);
  const base = `/library/${at.section.split("/")[0]}/`;
  return (
    <div className="ref-description">
      {section
        ? excerpt(section.blocks, at.anchor, max).map((b, i) => <BlockView key={i} block={b} base={base} />)
        : <p className="muted" aria-busy="true">Loading…</p>}
      <Citation at={at} />
    </div>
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
