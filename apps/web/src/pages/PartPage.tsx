import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { drawingsFor, partType, radioOf, squareOf, unitOf, type Layout, type Part } from "@ftdx5000/library/parts";
import { useParts } from "../library/useParts";
import { ZoomView } from "../library/ZoomView";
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
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/parts">Parts</Link> › <Link to={`/parts/${unit}#${first.ref.toLowerCase()}`}>{radioOf(list)}{list.unit} Unit</Link></nav>
      <h1>{first.ref} <span className="muted">{partType(first.ref, first.description)}</span></h1>
      {rows.map((p, i) => (
        <dl className="part-facts" key={i}>
          {[["Description", p.description], ["Value", p.value], ["Rating", p.rating], ["Tolerance", p.tolerance], ["Maker's designation", p.maker],
            ["Part number", p.partNumber], ["Version", p.version], ["Lots", p.lot], ["Side", p.side], ["Square", p.grid], ["Parts list page", String(p.page)]]
            .filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      ))}
      <h2>On the board</h2>
      <Drawings key={`${unit}/${first.ref}`} collection={list.collection} views={[...views.values()]} />
      <PartsAttribution list={list} cited={[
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

function Drawings({ collection, views }: { collection: string; views: { layout: Layout; row: Part }[] }) {
  const [at, setAt] = useState(0);
  const view = views[at] ?? views[0];
  const square = view && squareOf(view.layout, view.row);

  if (!view) return <p>The service manual has no layout drawing for this part.</p>;
  const { layout, row } = view;
  return (
    <>
      {views.length > 1 && (
        <div className="chips" role="group" aria-label="Drawing">
          {views.map((v, i) => (
            <button key={v.layout.page} type="button" className={`chip${i === at ? " active" : ""}`} aria-pressed={i === at} onClick={() => setAt(i)}>
              {v.layout.sides.length ? `Side ${v.layout.sides.join(" and ")}` : `p. ${v.layout.page}`}{lotsLabel(v.layout.lots)}
            </button>
          ))}
        </div>
      )}
      <p className="part-where">
        {square
          ? <>The shaded square is <strong>{row.grid}</strong>, side {row.side}. Look in it for the label <strong>{row.ref}</strong>.
              {layout.grid?.inferred && " The parts list's squares are not the ones printed on this drawing, so this square was worked out from where the parts are."}</>
          : <>No square is marked: {row.grid ? <>the list's square {row.grid} cannot be placed on this drawing's grid</> : "the list gives no square"}. Look for the label <strong>{row.ref}</strong>{row.side ? ` on side ${row.side}` : ""}.</>}
      </p>
      <ZoomView key={layout.page} src={`/library/${collection}/${layout.image}`} alt={`Parts layout drawing, p. ${layout.page}`}
        // Close up on the square; with none to go to, the whole board.
        start={square ? 3 : undefined} whole="Whole board" centreOn={square ? ".part-square" : undefined} centreLabel="Centre on square">
        {square && (
          <span className="part-square" aria-hidden="true"
            style={{ left: `${square.left * 100}%`, top: `${square.top * 100}%`, width: `${square.width * 100}%`, height: `${square.height * 100}%` }} />
        )}
      </ZoomView>
      <p className="meta">Parts layout drawing, p. {layout.page}</p>
    </>
  );
}
