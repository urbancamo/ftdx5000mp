import { useEffect, useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";
import { chapters, OUTLINE, shortTitle, slugOf } from "@ftdx5000/manual/outline";

const CHAPTERS = chapters(OUTLINE);

export function Layout() {
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setNavOpen(false), [location.pathname]);

  return (
    <div className="app">
      <header className="topbar">
        <button className="nav-toggle" onClick={() => setNavOpen((o) => !o)} aria-expanded={navOpen} aria-controls="toc">
          Contents
        </button>
        <Link to="/" className="brand">FTDX5000 <span>Manual</span></Link>
        <SearchBox />
        <nav className="toplinks"><NavLink to="/ask">Ask</NavLink> <NavLink to="/about">About &amp; sources</NavLink></nav>
      </header>
      <div className="body">
        <aside id="toc" className={`toc ${navOpen ? "open" : ""}`} aria-label="Manual contents">
          <TableOfContents />
        </aside>
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function SearchBox() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  return (
    <form role="search" className="searchbox" onSubmit={submit}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the manual…" aria-label="Search the manual" />
    </form>
  );
}

export function TableOfContents() {
  return (
    <ol className="toc-list">
      {CHAPTERS.map((ch) => (
        <li key={ch.title}>
          {ch.sections.length === 1 && ch.sections[0]!.path.length === 0 ? (
            <NavLink to={`/manual/${slugOf(ch.sections[0]!)}`}>{ch.title}</NavLink>
          ) : (
            <>
              <span className="toc-chapter">{ch.title}</span>
              <ol>
                {ch.sections.map((s) => (
                  <li key={s.id}>
                    <NavLink to={`/manual/${slugOf(s)}`}>{shortTitle(s)}</NavLink>
                  </li>
                ))}
              </ol>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
