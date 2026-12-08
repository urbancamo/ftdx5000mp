import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { Link, useSearchParams } from "react-router";
import { api } from "../../convex/_generated/api";
import type { ThreadEntry } from "../../convex/community";
import { dayText, kindLabel, outcomeLabel, reliabilityText } from "../library/reliability";

/** Threads shown before “Show more”: the whole group is several hundred. */
const PAGE = 100;

export function CommunityPage() {
  const threads = useQuery(api.community.list, {});
  useEffect(() => { document.title = "Community · FTDX5000MP Information Repository"; }, []);
  return threads ? <CommunityList threads={threads} /> : <p className="muted" aria-busy="true">Loading…</p>;
}

export function CommunityList({ threads }: { threads: ThreadEntry[] }) {
  const [params] = useSearchParams();
  const [shown, setShown] = useState(PAGE);
  const kind = params.get("kind"), outcome = params.get("outcome");
  const found = threads.filter((t) => (!kind || t.reliability?.kind === kind) && (!outcome || t.reliability?.outcome === outcome));

  const filter = (name: "kind" | "outcome", label: string, text: (value: string) => string) => {
    const values = [...new Set(threads.flatMap((t) => (t.reliability ? [t.reliability[name]] : [])))].sort();
    const to = (value: string | null) => {
      const next = new URLSearchParams(params);
      if (value) next.set(name, value); else next.delete(name);
      return `?${next}`;
    };
    return (
      <nav className="chips" aria-label={label}>
        {[null, ...values].map((value) => {
          const active = params.get(name) === value;
          return (
            <Link key={value ?? "all"} to={to(value)} className={`chip${active ? " active" : ""}`} aria-current={active ? "true" : undefined}>
              {value ? text(value) : `Any ${label.toLowerCase()}`}
            </Link>
          );
        })}
      </nav>
    );
  };

  return (
    <article className="prose community">
      <h1>Community</h1>
      <p className="lede">Experience from members of the group: fixes, set-ups and answers. It is theirs, not Yaesu’s; where they differ, go by Yaesu’s publications.</p>
      {threads.length === 0 ? <p>No community threads yet.</p> : (
        <>
          {filter("kind", "Kind", kindLabel)}
          {filter("outcome", "Outcome", outcomeLabel)}
          <p className="muted">{found.length} thread{found.length === 1 ? "" : "s"}</p>
          <ol className="results">
            {found.slice(0, shown).map((t) => (
              <li key={t.docId}>
                <Link to={t.path} className="result-title">{t.title}</Link>
                <div className="result-section">{reliabilityText(t.reliability)}</div>
                <cite>
                  {t.authorName}{t.updatedAt ? `, ${dayText(t.updatedAt)}` : ""}{t.containerTitle ? `, ${t.containerTitle}` : ""}
                  <span className="badge">community</span>
                </cite>
              </li>
            ))}
          </ol>
          {found.length > shown && <button type="button" className="chip" onClick={() => setShown((n) => n + PAGE)}>Show more</button>}
        </>
      )}
    </article>
  );
}
