import { Link } from "react-router";
import { outlineOf, PUBLICATIONS } from "@ftdx5000/library/outline";

/** One card per publication in the library, linking to its contents. */
export function PublicationCards() {
  return (
    <ul className="pub-cards">
      {PUBLICATIONS.map((p) => (
        <li key={p.id}>
          <Link to={`/library/${p.id}`} className="pub-card">
            <span className="pub-title">{p.title}</span>
            <span className="pub-meta">{p.publisher.name} · {p.edition} · {p.year} · {outlineOf(p.id).length ? `${outlineOf(p.id).length} sections` : "parts lists"}</span>
            <span className="pub-desc">{p.description}</span>
            <span className="pub-cta">{outlineOf(p.id).length ? "Read in full →" : "Browse →"}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
