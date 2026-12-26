import { Fragment, useEffect, type FormEvent } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router";
import { boardSlug, findParts, partType, radioOf, unitOf, type FoundPart, type PartsList } from "@ftdx5000/library/parts";
import { citationTitle, publicationById } from "@ftdx5000/library/outline";
import { pageRange } from "../library/citation";
import { useParts } from "../library/useParts";
import { NotFoundPage } from "./NotFoundPage";

export const partPath = (unit: string, ref: string) => `/parts/${unit}/${ref}`;

/** The Technical Supplements, and what each one's boards are headed. */
const SUPPLEMENTS = [
  { id: "technical-supplement", heading: "Board units" },
  { id: "vl-1000-supplement", heading: "VL-1000 board units" },
  { id: "dmu-2000-supplement", heading: "DMU-2000 board units" },
];

/** Every board's parts list, and a lookup by reference or part number. */
export function PartsPage() {
  const [params, setParams] = useSearchParams();
  const q = (params.get("q") ?? "").trim();
  const data = useParts();
  useEffect(() => { document.title = "Parts · FTDX5000MP Information Repository"; }, []);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setParams({ q: String(new FormData(e.currentTarget).get("q") ?? "") });
  };
  return (
    <article className="prose parts">
      <h1>Parts</h1>
      <p className="lede">Every part in the parts lists of the FTDX5000, VL-1000 and DMU-2000 service manuals. Look one up to see what it is and where it sits on its board.</p>
      <form role="search" className="searchbox inline-search" onSubmit={submit}>
        <input type="search" name="q" key={q} defaultValue={q} placeholder="Reference (Q1010) or part number (G3070298)" aria-label="Find a part" />
      </form>
      {!data ? <p className="muted" aria-busy="true">Loading…</p> : (
        <>
          {q && <PartMatches q={q} found={findParts(data.lists, q)} lists={data.lists} />}
          {SUPPLEMENTS.map(({ id, heading }) => (
            <Fragment key={id}>
              <h2>{heading}</h2>
              <ul className="cards">
                {data.lists.filter((l) => l.collection === id).map((l) => (
                  <li key={l.id}><Link to={`/parts/${unitOf(l)}`}>{l.unit} <span className="muted">{l.parts.length} parts</span></Link></li>
                ))}
              </ul>
              <PartsAttribution collection={id} />
            </Fragment>
          ))}
        </>
      )}
    </article>
  );
}

export function PartMatches({ q, found, lists }: { q: string; found: FoundPart[]; lists: PartsList[] }) {
  if (!found.length) return <p>No part matches “{q}”. References are letters and usually four digits, such as Q1010.</p>;
  const listOf = (unit: string) => lists.find((l) => unitOf(l) === unit);
  return (
    <ul className="part-matches">
      {found.map(({ unit, ref, row }) => (
        <li key={`${unit}/${ref}`}>
          <Link to={partPath(unit, ref)}>{ref}</Link> {partType(ref, row.description)}
          {row.value ? `, ${row.value}` : ""}{row.maker ? `, ${row.maker}` : ""}
          <span className="muted"> · {listOf(unit) && radioOf(listOf(unit)!)}{listOf(unit)?.unit} Unit</span>
        </li>
      ))}
    </ul>
  );
}

/** One board's parts list, as printed. */
export function PartsUnitPage() {
  const { unit = "" } = useParams();
  const { hash } = useLocation();
  const data = useParts();
  const list = data?.lists.find((l) => unitOf(l) === unit);
  useEffect(() => { if (list) document.title = `${list.unit} Unit parts · FTDX5000MP`; }, [list]);
  useEffect(() => {
    if (list && hash) document.getElementById(decodeURIComponent(hash.slice(1)).replace(/(-more)+$/, ""))?.scrollIntoView();
  }, [list, hash]);
  if (!data) return <p className="muted" aria-busy="true">Loading…</p>;
  if (!list) return <NotFoundPage />;
  const seen = new Set<string>();
  return (
    <article className="prose parts parts-unit">
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link to="/parts">Parts</Link></nav>
      <h1>{radioOf(list)}{list.unit} Unit parts list</h1>
      <p>
        <Link to={`/library/${list.collection}/circuit-${boardSlug(unit)}`}>Circuit diagram</Link>{" · "}
        <Link to={`/library/${list.collection}/layout-${boardSlug(unit)}`}>Parts layout</Link>
      </p>
      <div className="table-wrap">
        <table>
          <thead><tr>{["Ref", "Description", "Value", "Rating", "Tol.", "Maker's designation", "Part number", "Version", "Lot", "Side", "Square", "Page"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {list.parts.map((p, i) => {
              // Search results and citations link to a reference; only its first row takes the id.
              const id = seen.has(p.ref) ? undefined : p.ref.toLowerCase();
              seen.add(p.ref);
              return (
                <tr key={i} id={id}>
                  <td><Link to={partPath(unit, p.ref)}>{p.ref}</Link></td>
                  <td>{p.description}</td><td>{p.value}</td><td>{p.rating}</td><td>{p.tolerance}</td><td>{p.maker}</td>
                  <td>{p.partNumber}</td><td>{p.version}</td><td>{p.lot}</td><td>{p.side}</td><td>{p.grid}</td><td>{p.page}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <PartsAttribution list={list} />
    </article>
  );
}

export function PartsAttribution({ list, collection = list?.collection, cited = list && pageRange(list.pages) }: { list?: PartsList; collection?: string; cited?: string }) {
  const pub = publicationById(collection!)!;
  return (
    <footer className="attribution">
      <p>
        Source: <a href={pub.publisher.url} rel="noopener">{pub.publisher.name}</a>, {citationTitle(pub)}{cited ? `, ${cited}` : ""}.
      </p>
    </footer>
  );
}
