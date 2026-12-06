import { useAction } from "convex/react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../../convex/_generated/api";
import type { AskResult, AskSource } from "../../convex/ask";
import { pageRange, workTitle } from "../library/citation";

const MAX_CHARS = 500;

/** A random id per browser, so rate limits apply per visitor without accounts. */
function sessionId(): string {
  const key = "ftdx5000-session";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID().replace(/-/g, "");
    localStorage.setItem(key, id);
  }
  return id;
}

export function AskPage() {
  const ask = useAction(api.ask.ask);
  const [params] = useSearchParams();
  // A question passed in a link (e.g. from the front-panel explorer) is filled in, not sent: asking costs money.
  const [question, setQuestion] = useState(() => (params.get("q") ?? "").slice(0, MAX_CHARS));
  const [asked, setAsked] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AskResult | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    setBusy(true);
    setAsked(q);
    setResult(null);
    try {
      setResult(await ask({ question: q, sessionId: sessionId() }));
    } catch {
      setResult({ kind: "error", message: "Sorry, something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="prose ask">
      <h1>Ask</h1>
      <p className="muted">
        Questions are answered by Claude, an AI model, using only passages found in the sources on this site. Every
        statement links to the passage it came from: check the source before relying on it.
      </p>
      <form onSubmit={submit} className="ask-form">
        <textarea value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={MAX_CHARS} rows={3}
          placeholder="e.g. How do I set the CW keyer speed?" aria-label="Your question" />
        <div className="ask-actions">
          <span className="muted">{question.length}/{MAX_CHARS}</span>
          <button type="submit" disabled={busy || question.trim().length < 3}>{busy ? "Answering…" : "Ask"}</button>
        </div>
      </form>
      {busy && <p className="muted">Searching the library and writing an answer…</p>}
      {result && <AskAnswer question={asked} result={result} />}
    </article>
  );
}

export function AskAnswer({ question, result }: { question: string; result: AskResult }) {
  if (result.kind === "no_passages") {
    return <p>Nothing in the sources on this site matched “{question}”. Try different words, or <Link to={`/search?q=${encodeURIComponent(question)}`}>search</Link>.</p>;
  }
  if (result.kind !== "answer") return <p className="note note-caution">{result.message}</p>;
  if (result.status === "refused") return <p className="note note-caution">This question could not be answered. Please try rephrasing it.</p>;
  return (
    <section className="answer" aria-label="Answer">
      <div className="answer-text">
        {result.segments.map((s, i) => (
          <span key={i}>
            {s.text}
            {s.cites.map((n) => <sup key={n}><a href={`#source-${n + 1}`} className="cite">[{n + 1}]</a></sup>)}
          </span>
        ))}
      </div>
      {result.status === "truncated" && <p className="muted">(The answer was cut short.)</p>}
      {result.sources.length > 0 && (
        <>
          <h2>Sources</h2>
          <ol className="sources">
            {result.sources.map((s, i) => <li key={i} id={`source-${i + 1}`}><SourceLink source={s} /></li>)}
          </ol>
        </>
      )}
    </section>
  );
}

function SourceLink({ source: s }: { source: AskSource }) {
  const label = s.heading.slice(1).join(" › ") || s.title;
  const href = `${s.url}${s.anchor ? `#${s.anchor}` : ""}`;
  const where = workTitle(s);
  return (
    <>
      {s.url.startsWith("/") ? <Link to={href}>{label}</Link> : <a href={href} rel="noopener nofollow">{label}</a>}
      <cite> — {s.authorName}, {where}{s.pages.length ? `, ${pageRange(s.pages)}` : ""}</cite>
      {s.authority === "community" && <span className="badge">community</span>}
    </>
  );
}
