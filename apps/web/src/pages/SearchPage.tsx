import { useEffect } from "react";
import { useQuery } from "convex/react";
import { Link, useSearchParams } from "react-router";
import { PUBLICATIONS, publicationById } from "@ftdx5000/library/outline";
import { findParts, normaliseRef } from "@ftdx5000/library/parts";
import { useParts } from "../library/useParts";
import { PartMatches } from "./PartsPage";
import { api } from "../../convex/_generated/api";
import type { SearchHit } from "../../convex/search";
import { afterDash, pageRange, workTitle } from "../library/citation";

export function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const within = publicationById(params.get("in") ?? "")?.id;
  const community = params.get("in") === "community";
  const hits = useQuery(api.search.search, q.length >= 2 ? { q, limit: 20, ...(within ? { collection: within } : community ? { community } : {}) } : "skip");
  useEffect(() => { document.title = q ? `“${q}” · Search` : "Search · FTDX5000MP Information Repository"; }, [q]);
  const chosen = community ? "community" : within;
  const chip = (id: string | undefined, label: string) => (
    <Link key={id ?? "all"} to={`/search?q=${encodeURIComponent(q)}${id ? `&in=${id}` : ""}`} className={`chip${chosen === id ? " active" : ""}`}
      aria-current={chosen === id ? "true" : undefined}>{label}</Link>
  );
  return (
    <article className="prose search">
      <h1>Search</h1>
      {q.length >= 2 && (
        <nav className="chips" aria-label="Search within">
          {chip(undefined, "Everything")}
          {PUBLICATIONS.map((p) => chip(p.id, p.shortTitle))}
          {chip("community", "Community")}
        </nav>
      )}
      <PartHits q={q} />
      {q.length < 2 ? <p>Type at least two characters in the search box.</p>
        : hits === undefined ? <p className="muted">Searching…</p>
        : <SearchResults q={q} hits={hits} />}
    </article>
  );
}

/** A reference or part number goes straight to the part, ahead of the text results. */
export function PartHits({ q }: { q: string }) {
  // Only something shaped like a reference or part number is worth loading the parts lists for.
  const data = useParts(/^[A-Z]{1,3}\d{2,8}[A-Z]?$/.test(normaliseRef(q)));
  const found = data ? findParts(data.lists, q, 10) : [];
  if (!data || !found.length) return null;
  return (
    <section aria-label="Matching parts">
      <h2>Parts</h2>
      <PartMatches q={q} found={found} lists={data.lists} />
    </section>
  );
}

export function SearchResults({ q, hits }: { q: string; hits: SearchHit[] }) {
  if (hits.length === 0) return <p>No results for “{q}”.</p>;
  return (
    <>
      <p className="muted">{hits.length} result{hits.length === 1 ? "" : "s"} for “{q}”</p>
      <ol className="results">
        {hits.map((h) => (
          <li key={h.chunkId}>
            <HitTitle hit={h} />
            <div className="result-section">
              {h.threadUrl ? <Link to={h.threadUrl}>{h.title}</Link> : afterDash(h.heading[0] ?? h.title)}
            </div>
            <p className="snippet">{h.snippet}</p>
            <cite>
              {h.authorName}, {workTitle(h)}{h.pages.length ? `, ${pageRange(h.pages)}` : ""}
              {h.authority === "community" && <span className="badge">community</span>}
            </cite>
            {h.defersTo && <div className="result-section">Where they differ, <Link to={h.defersTo.url}>{h.defersTo.title}</Link> takes precedence.</div>}
          </li>
        ))}
      </ol>
    </>
  );
}

/** A member's post is read at its source (a third-party link); everything else is a page of ours. */
function HitTitle({ hit: h }: { hit: SearchHit }) {
  const label = h.heading.slice(1).join(" › ") || afterDash(h.heading[0] ?? h.title);
  const href = `${h.url}${h.anchor ? `#${h.anchor}` : ""}`;
  return h.url.startsWith("/")
    ? <Link to={href} className="result-title">{label}</Link>
    : <a href={href} className="result-title" rel="noopener nofollow">{label}</a>;
}
