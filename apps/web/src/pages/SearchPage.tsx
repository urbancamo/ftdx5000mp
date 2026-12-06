import { useEffect } from "react";
import { useQuery } from "convex/react";
import { Link, useSearchParams } from "react-router";
import { PUBLICATIONS, publicationById } from "@ftdx5000/library/outline";
import { api } from "../../convex/_generated/api";
import type { SearchHit } from "../../convex/search";
import { afterDash, pageRange, workTitle } from "../library/citation";

export function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const within = publicationById(params.get("in") ?? "")?.id;
  const hits = useQuery(api.search.search, q.length >= 2 ? { q, limit: 20, ...(within ? { collection: within } : {}) } : "skip");
  useEffect(() => { document.title = q ? `“${q}” · Search` : "Search · FTDX5000MP Information Repository"; }, [q]);
  const chip = (id: string | undefined, label: string) => (
    <Link key={id ?? "all"} to={`/search?q=${encodeURIComponent(q)}${id ? `&in=${id}` : ""}`} className={`chip${within === id ? " active" : ""}`}
      aria-current={within === id ? "true" : undefined}>{label}</Link>
  );
  return (
    <article className="prose search">
      <h1>Search</h1>
      {q.length >= 2 && (
        <nav className="chips" aria-label="Search within">
          {chip(undefined, "Everything")}
          {PUBLICATIONS.map((p) => chip(p.id, p.shortTitle))}
        </nav>
      )}
      {q.length < 2 ? <p>Type at least two characters in the search box.</p>
        : hits === undefined ? <p className="muted">Searching…</p>
        : <SearchResults q={q} hits={hits} />}
    </article>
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
            <Link to={`${h.url}${h.anchor ? `#${h.anchor}` : ""}`} className="result-title">
              {h.heading.slice(1).join(" › ") || afterDash(h.heading[0] ?? h.title)}
            </Link>
            <div className="result-section">{afterDash(h.heading[0] ?? h.title)}</div>
            <p className="snippet">{h.snippet}</p>
            <cite>
              {h.authorName}, {workTitle(h)}{h.pages.length ? `, ${pageRange(h.pages)}` : ""}
              {h.authority === "community" && <span className="badge">community</span>}
            </cite>
          </li>
        ))}
      </ol>
    </>
  );
}
