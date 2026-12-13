import { useEffect } from "react";
import { Link } from "react-router";
import { citationTitle, outlineOf, PUBLICATIONS } from "@ftdx5000/library/outline";

export function AboutPage() {
  useEffect(() => { document.title = "About & sources · FTDX5000MP Information Repository"; }, []);
  return (
    <article className="prose">
      <h1>About &amp; sources</h1>
      <p>
        This site collects information on the Yaesu FTDX5000 series transceivers (FTDX5000, FTDX5000D and FTDX5000MP) in a
        searchable form. It is an independent project and is not affiliated with or endorsed by Yaesu or microHAM.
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
      <h2>Community</h2>
      <p>
        The <a href="https://groups.io/g/FTdx-5000" rel="noopener">FTdx-5000 group on groups.io</a> is where owners share
        their experience, and the <Link to="/community">community pages</Link> draw on it with credit to each member. Each
        thread is shown as a summary written by Claude and a short excerpt of each post, linked to the message; email
        addresses and telephone numbers are removed. To have your posts or a thread removed,
        {" "}<a href="https://github.com/urbancamo/ftdx5000mp/issues" rel="noopener">ask here</a>.
      </p>
      <h2>Ask</h2>
      <p>
        Questions are answered by Claude, an AI model from Anthropic, using only passages retrieved from these sources. Each
        answer cites the passages it used, linked to the page.
      </p>
    </article>
  );
}
