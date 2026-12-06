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
      <p>
        The wording is kept exactly as printed, including the originals’ spelling; suspected errors are recorded separately
        rather than corrected in the text. The front-panel photograph on the home page is believed to be a Yaesu product
        photograph; its source has not yet been confirmed.
      </p>
      <p>
        Community sources (such as user groups) may be added later. They will always be shown separately from Yaesu’s text
        and credited to their authors with a link to where they were posted.
      </p>
      <h2>How the conversion is checked</h2>
      <p>
        Each section is compared with the PDF’s own text, word for word and in order; tables are checked row by row. Content
        read from drawings (such as connector pin labels) is marked and checked by hand. Sections marked “not yet reviewed”
        have passed the automatic checks but have not yet been read through by a person.
      </p>
      <h2>Ask</h2>
      <p>
        Questions are answered by Claude, an AI model from Anthropic, using only passages retrieved from these sources. Each
        answer cites the passages it used, linked to the page.
      </p>
    </article>
  );
}
