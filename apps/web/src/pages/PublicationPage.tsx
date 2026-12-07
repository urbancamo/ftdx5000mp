import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { chapters, citationTitle, outlineOf, publicationById, shortTitle, type SectionInfo } from "@ftdx5000/library/outline";
import { pageRange } from "../library/citation";
import { NotFoundPage } from "./NotFoundPage";

/** A publication's cover page: what it is, and its full contents. */
export function PublicationPage() {
  const { pub: id = "" } = useParams();
  const pub = publicationById(id);
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  useEffect(() => { if (pub) document.title = `${pub.title} · FTDX5000MP Information Repository`; }, [pub]);
  if (!pub) return <NotFoundPage />;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}&in=${pub.id}`);
  };
  return (
    <article className="prose publication">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/library">Library</Link></nav>
      <h1>{pub.title}</h1>
      <p className="meta">{pub.publisher.name} · {pub.edition} · © {pub.year}</p>
      <p className="lede">{pub.description}</p>
      <form role="search" className="searchbox inline-search" onSubmit={submit}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search the ${pub.shortTitle}…`} aria-label={`Search the ${pub.title}`} />
      </form>
      {pub.partsUrl && <p><Link to={pub.partsUrl} className="button">Parts lists and board layouts</Link></p>}
      {pub.pdf && <p><a href={pub.pdf.url} download>Download the PDF</a> <span className="muted">({pub.publisher.name}’s original, {pub.pdf.size})</span></p>}
      {outlineOf(pub.id).length > 0 && <h2>Contents</h2>}
      <ol className="contents">
        {chapters(outlineOf(pub.id)).map((ch) => (
          <li key={ch.title}>
            {ch.sections.length === 1 && ch.sections[0]!.path.length === 0 ? (
              <ContentsLink s={ch.sections[0]!} />
            ) : (
              <>
                <span className="contents-chapter">{ch.title}</span>
                <ol>{ch.sections.map((s) => <li key={s.id}><ContentsLink s={s} /></li>)}</ol>
              </>
            )}
          </li>
        ))}
      </ol>
      <footer className="attribution">
        <p>Source: <a href={pub.publisher.url} rel="noopener">{pub.publisher.name}</a>, {citationTitle(pub)}, © {pub.year}.</p>
      </footer>
    </article>
  );
}

function ContentsLink({ s }: { s: SectionInfo }) {
  return (
    <>
      <Link to={s.attribution.url}>{shortTitle(s)}</Link> <span className="muted">{pageRange(s.pages)}</span>
    </>
  );
}
