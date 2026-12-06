import { useEffect } from "react";
import { PublicationCards } from "../library/PublicationCards";

export function LibraryPage() {
  useEffect(() => { document.title = "Library · FTDX5000MP Information Repository"; }, []);
  return (
    <article className="prose">
      <h1>Library</h1>
      <p className="lede">The publications on this site, each in full. Search and Ask work across all of them.</p>
      <PublicationCards />
    </article>
  );
}
