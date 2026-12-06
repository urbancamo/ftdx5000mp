import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <article className="prose">
      <h1>Page not found</h1>
      <p>That page isn’t part of the manual. <Link to="/">Back to the start</Link>.</p>
    </article>
  );
}
