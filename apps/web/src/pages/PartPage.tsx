import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { drawingsFor, partType, squareOf, unitOf, type Layout, type Part } from "@ftdx5000/library/parts";
import { useParts } from "../library/useParts";
import { PartsAttribution } from "./PartsPage";
import { NotFoundPage } from "./NotFoundPage";

/** One part on one board: what the parts list says, and where it is on the layout drawing. */
export function PartPage() {
  const { unit = "", ref = "" } = useParams();
  const data = useParts();
  const list = data?.lists.find((l) => unitOf(l) === unit);
  const rows = list?.parts.filter((p) => p.ref === ref.toUpperCase()) ?? [];
  useEffect(() => { document.title = `${ref.toUpperCase()} · FTDX5000MP parts`; }, [ref]);
  if (!data) return <p className="muted" aria-busy="true">Loading…</p>;
  if (!list || !rows.length) return <NotFoundPage />;
  const first = rows[0]!;

  // A part can be listed more than once (by version or lot, now and then at another place): one choice per drawing.
  const views = new Map<number, { layout: Layout; row: Part }>();
  for (const row of rows) for (const layout of drawingsFor(data.layouts, unit, row)) if (!views.has(layout.page)) views.set(layout.page, { layout, row });

  return (
    <article className="prose parts part">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/parts">Parts</Link> › <Link to={`/parts/${unit}#${first.ref.toLowerCase()}`}>{list.unit} Unit</Link></nav>
      <h1>{first.ref} <span className="muted">{partType(first.ref, first.description)}</span></h1>
      {rows.map((p, i) => (
        <dl className="part-facts" key={i}>
          {[["Description", p.description], ["Value", p.value], ["Rating", p.rating], ["Tolerance", p.tolerance], ["Maker's designation", p.maker],
            ["Part number", p.partNumber], ["Version", p.version], ["Lots", p.lot], ["Side", p.side], ["Square", p.grid], ["Parts list page", String(p.page)]]
            .filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      ))}
      <h2>On the board</h2>
      <Drawings key={`${unit}/${first.ref}`} views={[...views.values()]} />
      <PartsAttribution cited={[
        `parts list ${pages(rows.map((r) => r.page))}`,
        ...(views.size ? [`layout drawing${views.size > 1 ? "s" : ""} ${pages([...views.keys()])}`] : []),
      ].join("; ")} />
    </article>
  );
}

/** Separate pages, not a range: "p. 71", "pp. 47, 51, 55". */
const pages = (of: number[]) => {
  const each = [...new Set(of)].sort((a, b) => a - b);
  return `${each.length > 1 ? "pp." : "p."} ${each.join(", ")}`;
};

const lotsLabel = ([from, to]: Layout["lots"]) => (to === null ? (from === 1 ? "" : `, lots ${from} onwards`) : from === to ? `, lot ${from}` : `, lots ${from}–${to}`);

function Drawings({ views }: { views: { layout: Layout; row: Part }[] }) {
  const [at, setAt] = useState(0);
  const [zoom, setZoom] = useState(true);
  const frame = useRef<HTMLDivElement>(null);
  const view = views[at] ?? views[0];
  const square = view && squareOf(view.layout, view.row);

  // Bring the square into the middle of the frame, once the image has its size.
  const centre = () => {
    const box = frame.current, mark = box?.querySelector<HTMLElement>(".part-square");
    if (!box || !mark) return;
    box.scrollLeft = mark.offsetLeft + mark.offsetWidth / 2 - box.clientWidth / 2;
    box.scrollTop = mark.offsetTop + mark.offsetHeight / 2 - box.clientHeight / 2;
  };
  useEffect(centre, [at, zoom]);

  if (!view) return <p>The service manual has no layout drawing for this part.</p>;
  const { layout, row } = view;
  return (
    <>
      <div className="chips" role="group" aria-label="Drawing">
        {views.length > 1 && views.map((v, i) => (
          <button key={v.layout.page} type="button" className={`chip${i === at ? " active" : ""}`} aria-pressed={i === at} onClick={() => setAt(i)}>
            Side {v.layout.sides.join(" and ")}{lotsLabel(v.layout.lots)}
          </button>
        ))}
        <button type="button" className="chip" aria-pressed={zoom} onClick={() => setZoom((z) => !z)}>{zoom ? "Show whole board" : "Zoom in"}</button>
      </div>
      <p className="part-where">
        {square
          ? <>The shaded square is <strong>{row.grid}</strong>, side {row.side}. Look in it for the label <strong>{row.ref}</strong>.
              {layout.grid?.inferred && " The parts list's squares are not the ones printed on this drawing, so this square was worked out from where the parts are."}</>
          : <>No square is marked: {row.grid ? <>the list's square {row.grid} cannot be placed on this drawing's grid</> : "the list gives no square"}. Look for the label <strong>{row.ref}</strong>{row.side ? ` on side ${row.side}` : ""}.</>}
      </p>
      <div className={`drawing${zoom ? " zoomed" : ""}`} ref={frame}>
        <div className="drawing-sheet">
          <img src={`/library/technical-supplement/${layout.image}`} alt={`Parts layout drawing, p. ${layout.page}`} onLoad={centre} />
          {square && (
            <span className="part-square" aria-hidden="true"
              style={{ left: `${square.left * 100}%`, top: `${square.top * 100}%`, width: `${square.width * 100}%`, height: `${square.height * 100}%` }} />
          )}
        </div>
      </div>
      <p className="meta">Parts layout drawing, p. {layout.page}</p>
    </>
  );
}
