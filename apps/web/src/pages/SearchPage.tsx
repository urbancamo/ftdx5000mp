import { useQuery } from "convex/react";
import { Link, useSearchParams } from "react-router";
import { api } from "../../convex/_generated/api";
import type { SearchHit } from "../../convex/search";
import { MANUAL_SOURCE, pageRange } from "../manual/citation";

export function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const hits = useQuery(api.search.search, q.length >= 2 ? { q, limit: 20 } : "skip");
  return (
    <article className="prose search">
      <h1>Search</h1>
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
              {h.heading.slice(1).join(" › ") || h.heading[0]}
            </Link>
            <div className="result-section">{h.heading[0]?.replace(/^FTDX5000 Operating Manual — /, "")}</div>
            <p className="snippet">{h.snippet}</p>
            <cite>
              {h.authorName}, {h.source === "manual" ? MANUAL_SOURCE : h.title}{h.pages.length ? `, ${pageRange(h.pages)}` : ""}
              {h.authority === "community" && <span className="badge">community</span>}
            </cite>
          </li>
        ))}
      </ol>
    </>
  );
}
