import { Link } from "react-router";
import { MANUAL, slugOf } from "@ftdx5000/manual";

const QUICK = ["front-panel-controls-1", "menu-mode-using", "menu-items-052-177", "connector-pinouts", "specifications", "split-operation"];

export function HomePage() {
  const quick = QUICK.flatMap((slug) => MANUAL.filter((s) => slugOf(s) === slug));
  return (
    <article className="prose home">
      <h1>FTDX5000 Operating Manual</h1>
      <p className="lede">
        The operating manual for the Yaesu FTDX5000, FTDX5000D and FTDX5000MP HF/50 MHz transceivers, online and searchable.
        Every page is converted from Yaesu’s manual and keeps its printed page numbers, so you can always check the original.
      </p>
      <h2>Start here</h2>
      <ul className="cards">
        {quick.map((s) => (
          <li key={s.id}>
            <Link to={`/manual/${slugOf(s)}`}>{s.attribution.title.replace(/^FTDX5000 Operating Manual — /, "")}</Link>
          </li>
        ))}
      </ul>
      <p>Browse the full contents in the sidebar, or search for a control, menu item or feature.</p>
      <p className="muted">
        Source: Yaesu Musen Co., Ltd., FTDX5000 Series Operating Manual (EH036H207), © 2013 Yaesu Musen Co., Ltd.
        See <Link to="/about">About &amp; sources</Link>.
      </p>
    </article>
  );
}
