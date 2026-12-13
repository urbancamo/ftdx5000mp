import { useEffect } from "react";
import { Link } from "react-router";
import { infoById, shortTitle } from "@ftdx5000/library/outline";
import { FrontPanel } from "../home/FrontPanel";
import { PublicationCards } from "../library/PublicationCards";

const QUICK = [
  "operating-manual/menu-mode-using",
  "operating-manual/split-operation",
  "operating-manual/connector-pinouts",
  "operating-manual/specifications",
  "cat-reference/control-command",
  "cat-reference/control-command-list",
  "station-monitor/spectrum-scope",
];

export function HomePage() {
  useEffect(() => { document.title = "FTDX5000MP Information Repository"; }, []);
  const quick = QUICK.flatMap((id) => infoById(id) ?? []);
  return (
    <article className="prose home">
      <h1>FTDX5000MP Information Repository</h1>
      <p className="lede">
        Information on the Yaesu FTDX5000, FTDX5000D and FTDX5000MP HF/50 MHz transceivers, in one place: Yaesu’s
        manuals, and microHAM’s for its micro KEYER III and II, in full and searchable, and answers to your questions drawn from them, each linked to the page it came from.
      </p>
      <p className="home-actions">
        <Link to="/ask" className="button">Ask a question</Link>
        <Link to="/library" className="button button-quiet">Browse the library</Link>
      </p>

      <FrontPanel />

      <h2>The library</h2>
      <p>Each publication is converted from its publisher’s PDF with its printed page numbers, so you can always check the original.</p>
      <PublicationCards />

      <h2>Popular pages</h2>
      <ul className="cards">
        {quick.map((s) => (
          <li key={s.id}><Link to={s.attribution.url}>{shortTitle(s)}</Link></li>
        ))}
      </ul>
      <p className="muted">
        Sources: publications of Yaesu Musen Co., Ltd. and microHAM, credited on every page. See <Link to="/about">About &amp; sources</Link>.
      </p>
    </article>
  );
}
