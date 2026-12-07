import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { citationTitle, infoById, publicationById } from "@ftdx5000/library/outline";
import { BlockView } from "../library/Blocks";
import { excerpt } from "../library/excerpt";
import { pageRange } from "../library/citation";
import { useSection } from "../library/useSection";
import { FRONT_PANEL, type Hotspot } from "./frontPanelData";

/** The front-panel photograph with clickable controls; choosing one opens the manual's description of it. */
export function FrontPanel() {
  const [selected, setSelected] = useState<Hotspot | null>(null);
  return (
    <section className="front-panel" aria-labelledby="front-panel-title">
      <h2 id="front-panel-title">Explore the front panel</h2>
      <p className="muted">Choose a control to see what it does, in the operating manual’s own words.</p>
      <figure className="panel-photo">
        <div className="panel-stage">
          <img
            src="/images/ftdx5000-front-1200.jpg"
            srcSet="/images/ftdx5000-front-1200.jpg 1200w, /images/ftdx5000-front-2000.jpg 2000w"
            sizes="(max-width: 900px) 100vw, 60rem"
            width={2000} height={889}
            alt="The front panel of the FTDX5000, with the SM-5000 station monitor on top."
          />
          {FRONT_PANEL.map((h) => {
            const [x, y, w, hgt] = h.box;
            return (
              <button
                key={h.id}
                type="button"
                className={`hotspot${selected?.id === h.id ? " active" : ""}`}
                style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${hgt}%` }}
                aria-label={h.label}
                aria-pressed={selected?.id === h.id}
                title={h.label}
                onClick={() => setSelected((s) => (s?.id === h.id ? null : h))}
              />
            );
          })}
        </div>
        <figcaption>Photograph: FTDX5000 with the optional SM-5000 Station Monitor (believed to be a Yaesu product photograph).</figcaption>
      </figure>
      {selected && <Feature key={selected.id} hotspot={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}

function Feature({ hotspot: h, onClose }: { hotspot: Hotspot; onClose: () => void }) {
  const info = infoById(h.section);
  const section = useSection(h.section);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" }); }, []);
  const pub = info && publicationById(info.collection);
  const blocks = section ? excerpt(section.blocks, h.anchor) : [];
  const pages = [...new Set(blocks.flatMap((b) => (b.page ? [b.page] : [])))];
  const href = `${info?.attribution.url ?? "/library"}${h.anchor ? `#${h.anchor}` : ""}`;
  return (
    <section ref={ref} className="feature" aria-live="polite" aria-label={h.label}>
      <div className="feature-head">
        <h3>{h.label}</h3>
        <button type="button" className="feature-close" onClick={onClose} aria-label="Close">×</button>
      </div>
      <p className="lede">{h.summary}</p>
      {section === undefined ? <p className="muted" aria-busy="true">Loading…</p> : (
        <div className="feature-excerpt">
          {blocks.map((b, i) => <BlockView key={i} block={b} base={`/library/${info?.collection}/`} />)}
        </div>
      )}
      <p className="feature-links">
        <Link to={href}>Read it in the manual →</Link>
        <Link to={`/ask?q=${encodeURIComponent(`How do I use the ${h.label}?`)}`}>Ask about it →</Link>
      </p>
      {pub && info && (
        <p className="feature-cite">
          Source: {pub.publisher.name}, {citationTitle(pub)}{pages.length ? `, ${pageRange(pages)}` : ""}.
        </p>
      )}
    </section>
  );
}
