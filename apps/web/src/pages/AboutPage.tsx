import { useEffect } from "react";
import { citationTitle, outlineOf, PUBLICATIONS } from "@ftdx5000/library/outline";

export function AboutPage() {
  useEffect(() => { document.title = "About & sources · FTDX5000MP Information Repository"; }, []);
  return (
    <article className="prose">
      <h1>About &amp; sources</h1>
      <p>
        This site collects information on the Yaesu FTDX5000 series transceivers (FTDX5000, FTDX5000D and FTDX5000MP) in a
        searchable form. It is an independent project and is not affiliated with or endorsed by Yaesu.
      </p>
      <h2>Sources</h2>
      <ul>
        {PUBLICATIONS.map((p) => (
          <li key={p.id}>
            <strong>{citationTitle(p)}</strong> — {p.publisher.name}, © {p.year}. {outlineOf(p.id).length} sections, each
            showing the printed pages it came from.
          </li>
        ))}
      </ul>
      <h2>Ask</h2>
      <p>
        Questions are answered by Claude, an AI model from Anthropic, using only passages retrieved from these sources. Each
        answer cites the passages it used, linked to the page.
      </p>
    </article>
  );
}
