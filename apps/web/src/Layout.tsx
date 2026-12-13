import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router";
import { chapters, outlineOf, PUBLICATIONS, shortTitle } from "@ftdx5000/library/outline";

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
        <Link to="/" className="brand">FTDX5000MP <span>Information Repository</span></Link>
        <SearchBox />
        <nav className="toplinks">
          <NavLink to="/library">Library</NavLink> <NavLink to="/parts">Parts</NavLink> <NavLink to="/community">Community</NavLink> <NavLink to="/ask">Ask</NavLink> <NavLink to="/about">About &amp; sources</NavLink>
        </nav>
      </header>
      <div className="body">
        <aside id="toc" className={`toc ${navOpen ? "open" : ""}`} aria-label="Library contents">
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
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the library…" aria-label="Search the library" />
    </form>
  );
}

/** Every publication; the one being read (from the URL) is expanded to its full contents, until its name is clicked. */
export function TableOfContents() {
  const { pathname, key } = useLocation();
  const current = /^\/library\/([^/]+)/.exec(pathname)?.[1];
  // Collapsing lasts until the next navigation, which includes clicking the name again (to its contents page).
  const [collapsedAt, setCollapsedAt] = useState<string>();
  const collapse = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // opening it in a new tab or window
    e.preventDefault();
    setCollapsedAt(key);
  };
  return (
    <ol className="toc-list">
      {PUBLICATIONS.map((p) => {
        const open = current === p.id && collapsedAt !== key;
        return (
          <li key={p.id} className="toc-pub">
            <NavLink to={`/library/${p.id}`} end className="toc-pub-link" aria-expanded={open} onClick={open ? collapse : undefined}>{p.shortTitle}</NavLink>
            {open && <PublicationToc id={p.id} />}
          </li>
        );
      })}
    </ol>
  );
}

function PublicationToc({ id }: { id: string }) {
  return (
    <ol className="toc-pub-contents">
      {chapters(outlineOf(id)).map((ch) => (
        <li key={ch.title}>
          {ch.sections.length === 1 && ch.sections[0]!.path.length === 0 ? (
            <NavLink to={ch.sections[0]!.attribution.url}>{ch.title}</NavLink>
          ) : (
            <>
              <span className="toc-chapter">{ch.title}</span>
              <ol>
                {ch.sections.map((s) => (
                  <li key={s.id}><NavLink to={s.attribution.url}>{shortTitle(s)}</NavLink></li>
                ))}
              </ol>
            </>
          )}
        </li>
      ))}
    </ol>
  );
}
