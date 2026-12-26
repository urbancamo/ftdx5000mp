import { boardSlug, unitOf } from "@ftdx5000/library/parts";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { LIBRARY, PUBLICATIONS, citationTitle, publicationById, shortTitle } from "@ftdx5000/library";
import { SectionPage, LegacyManualRedirect } from "./pages/SectionPage";
import { PublicationPage } from "./pages/PublicationPage";
import { TableOfContents } from "./Layout";
import { SearchResults } from "./pages/SearchPage";
import { AskAnswer } from "./pages/AskPage";
import { BlockView } from "./library/Blocks";
import { pageRange } from "./library/citation";
import { excerpt } from "./library/excerpt";
import { FrontPanel } from "./home/FrontPanel";
import { FRONT_PANEL } from "./home/frontPanelData";
import { PartsPage, PartsUnitPage } from "./pages/PartsPage";
import { PartPage } from "./pages/PartPage";
import { PartHits } from "./pages/SearchPage";

const SECTION_ROUTE = "library/:pub/:slug";
const at = (path: string, element: React.ReactNode, route = SECTION_ROUTE) =>
  render(<RouterProvider router={createMemoryRouter([{ path: route, element }, { path: "*", element }], { initialEntries: [path] })} />);

describe("section pages", () => {
  it("renders every section of every publication, with its title, pages and attribution", async () => {
    for (const s of LIBRARY) {
      const pub = publicationById(s.collection)!;
      const { unmount, container } = at(s.attribution.url, <SectionPage />);
      await waitFor(() => expect(container.querySelector("[aria-busy]")).toBeNull(), { timeout: 5000 });
      expect(container.querySelectorAll(".prose > :not(nav, h1, .meta, .defers, footer)").length).toBeGreaterThan(0);
      expect(container.querySelector("h1")?.textContent).toBe(shortTitle(s));
      expect(container.querySelector(".attribution")?.textContent).toContain(`${pub.publisher.name}, ${citationTitle(pub)}`);
      expect(container.querySelector(".meta")?.textContent).toContain(pageRange(s.pages));
      unmount();
    }
  }, 60_000); // every section, each loaded on demand

  it("renders the menu table with all its rows", async () => {
    const { container } = at("/library/operating-manual/menu-items-052-177", <SectionPage />);
    await waitFor(() => expect(container.querySelector("tbody")).not.toBeNull(), { timeout: 5000 });
    expect(container.querySelectorAll("tbody tr")).toHaveLength(126);
  });

  it("serves figures from the publication's folder", async () => {
    const { container } = at("/library/cat-reference/overview", <SectionPage />);
    await waitFor(() => expect(container.querySelector("img")).not.toBeNull(), { timeout: 5000 });
    expect(container.querySelector("img")?.getAttribute("src")).toMatch(/^\/library\/cat-reference\/figures\//);
  });

  it("shows not found for an unknown section or publication", () => {
    at("/library/operating-manual/no-such-section", <SectionPage />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });

  it("redirects old manual links into the library", async () => {
    const router = createMemoryRouter([
      { path: "manual/:slug", element: <LegacyManualRedirect /> },
      { path: SECTION_ROUTE, element: <SectionPage /> },
    ], { initialEntries: ["/manual/split-operation"] });
    render(<RouterProvider router={router} />);
    await waitFor(() => expect(router.state.location.pathname).toBe("/library/operating-manual/split-operation"), { timeout: 5000 });
  });
});

describe("a section that defers to another publication", () => {
  it("says which to go by, with a link, above the printed text", async () => {
    const { container } = at("/library/technical-supplement/specifications", <SectionPage />);
    const note = container.querySelector(".defers")!;
    expect(note.textContent).toContain("Where this differs");
    expect(within(note as HTMLElement).getByRole("link")).toHaveAttribute("href", "/library/operating-manual/specifications");
  });
});

describe("publication pages", () => {
  it("list every section of the publication", () => {
    for (const p of PUBLICATIONS) {
      const { container, unmount } = at(`/library/${p.id}`, <PublicationPage />, "library/:pub");
      const hrefs = [...container.querySelectorAll(".contents a")].map((a) => a.getAttribute("href"));
      expect(hrefs).toEqual(LIBRARY.filter((s) => s.collection === p.id).map((s) => s.attribution.url));
      unmount();
    }
  });
});

describe("the technical supplement's cover page", () => {
  it("links to the parts lists and offers the manual's PDF, which the build copies", () => {
    at("/library/technical-supplement", <PublicationPage />, "library/:pub");
    expect(screen.getByRole("link", { name: "Parts lists and board layouts" })).toHaveAttribute("href", "/parts");
    const pdf = screen.getByRole("link", { name: /Download the PDF/ });
    expect(pdf).toHaveAttribute("href", "/library/technical-supplement/yaesu_ftdx5000_sm.pdf");
    expect(pdf).toHaveAttribute("download");
    expect(pdf.parentElement!.textContent).toContain("35 MB");
  });
});

describe("table of contents", () => {
  it("lists every publication and expands the one being read", () => {
    const { container } = at("/library/cat-reference/overview", <TableOfContents />);
    const pubs = [...container.querySelectorAll(".toc-pub-link")].map((a) => a.getAttribute("href"));
    expect(pubs).toEqual(PUBLICATIONS.map((p) => `/library/${p.id}`));
    const sections = [...container.querySelectorAll(".toc-pub-contents a")].map((a) => a.getAttribute("href"));
    expect(sections).toEqual(LIBRARY.filter((s) => s.collection === "cat-reference").map((s) => s.attribution.url));
  });

  const open = () => {
    const router = createMemoryRouter([{ path: "*", element: <TableOfContents /> }], { initialEntries: ["/library/cat-reference/overview"] });
    const { container } = render(<RouterProvider router={router} />);
    const name = screen.getByRole("link", { name: publicationById("cat-reference")!.shortTitle });
    const expanded = () => container.querySelector(".toc-pub-contents") !== null;
    return { router, name, expanded };
  };

  it("collapses the expanded publication when its name is clicked, without leaving the page", () => {
    const { router, name, expanded } = open();
    expect(name).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(name);
    expect(expanded()).toBe(false);
    expect(name).toHaveAttribute("aria-expanded", "false");
    expect(router.state.location.pathname).toBe("/library/cat-reference/overview");
  });

  it("expands it again on the next click, at the publication's contents page", async () => {
    const { router, name, expanded } = open();
    fireEvent.click(name);
    fireEvent.click(name);
    await waitFor(() => expect(expanded()).toBe(true));
    expect(router.state.location.pathname).toBe("/library/cat-reference");
    fireEvent.click(name);
    expect(expanded()).toBe(false);
  });

  it("leaves a click that opens a new tab to the browser", () => {
    const { name, expanded } = open();
    fireEvent.click(name, { metaKey: true });
    expect(expanded()).toBe(true);
  });
});

describe("blocks", () => {
  it("renders inline markup as elements, never as HTML", () => {
    const { container } = render(<BlockView base="/library/operating-manual/" block={{ type: "p", text: "Press **[MENU]**, see `MONI` <script>x</script>" }} />);
    expect(container.querySelector("strong")?.textContent).toBe("[MENU]");
    expect(container.querySelector("kbd")?.textContent).toBe("MONI");
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain("<script>x</script>");
  });

  it("name who added a note that is not part of the printed text", () => {
    const { container } = render(<BlockView base="/" block={{ type: "note", tone: "note", text: "Printed as 05-04.", by: { author: { name: "FTDX5000MP Information Repository" }, url: "/about", title: "Site note" } }} />);
    expect(container.querySelector(".note-by")?.textContent).toBe("Added by FTDX5000MP Information Repository; not part of the printed text.");
    expect(container.querySelector(".note-by a")).toHaveAttribute("href", "/about");
  });

  it("continues numbered lists from their start", () => {
    const { container } = render(<BlockView base="/" block={{ type: "list", ordered: true, start: 4, items: ["a"] }} />);
    expect(container.querySelector("ol")?.getAttribute("start")).toBe("4");
  });

  it("excerpts the blocks under a heading", () => {
    const blocks = [
      { type: "heading", level: 2, id: "a", text: "A" }, { type: "p", text: "a1" },
      { type: "heading", level: 3, id: "a-sub", text: "A sub" }, { type: "p", text: "a2" },
      { type: "heading", level: 2, id: "b", text: "B" }, { type: "p", text: "b1" },
    ] as const;
    expect(excerpt([...blocks], "a").map((b) => ("text" in b ? b.text : ""))).toEqual(["a1", "A sub", "a2"]);
    expect(excerpt([...blocks], "missing")).toEqual([]);
  });
});

describe("front panel", () => {
  it("points every hotspot at a heading that exists in the library", () => {
    for (const h of FRONT_PANEL) {
      const s = LIBRARY.find((x) => x.id === h.section);
      expect(s, h.id).toBeDefined();
      if (h.anchor) expect(s!.blocks.some((b) => b.type === "heading" && b.id === h.anchor), `${h.id} → ${h.anchor}`).toBe(true);
      const [x, y, w, hh] = h.box;
      expect(x >= 0 && y >= 0 && x + w <= 100 && y + hh <= 100, h.id).toBe(true);
    }
  });

  it("has a highlight for every control the manuals describe on the front panel", () => {
    const anchors = new Set(FRONT_PANEL.map((h) => `${h.section}#${h.anchor}`));
    const missing: string[] = [];
    for (const n of [1, 2, 3, 4, 5, 6, 7]) {
      const id = `operating-manual/front-panel-controls-${n}`;
      const headings = LIBRARY.find((s) => s.id === id)!.blocks.flatMap((b) => (b.type === "heading" ? [b] : []));
      headings.forEach((h, i) => {
        if (!/^(\p{No}|〔)/u.test(h.text)) return; // the numbered controls
        const subs: string[] = [];
        for (const next of headings.slice(i + 1)) {
          if (next.level <= h.level) break;
          subs.push(next.id!);
        }
        // A numbered pair (two knobs, or STO and RCL) is described one by one: each needs its own.
        for (const want of subs.length ? subs : [h.id!]) if (!anchors.has(`${id}#${want}`)) missing.push(`${n}#${want}`);
      });
    }
    for (const want of ["speaker", "display", "contrast-switch", "a-b-switch", "mute-a-mute-b-switches"]) {
      if (!anchors.has(`station-monitor/front-and-rear-panels#${want}`)) missing.push(`sm-5000#${want}`);
    }
    expect(missing).toEqual([]);
  });

  it("gives each key its own highlight", () => {
    const labels = FRONT_PANEL.map((h) => h.label);
    for (const key of ["1.8", "3.5", "7.0", "10", "14", "18", "21", "24.5", "28/29", "GEN", "50", "ENT"]) expect(labels).toContain(`${key} band key`);
    for (const mode of ["LSB", "USB", "CW", "AM/FM", "RTTY", "PKT"]) expect(labels).toContain(`${mode} mode switch`);
    for (const label of ["A switch", "B switch", "DOWN switch", "UP switch", "SM-5000 contrast − switch", "SM-5000 contrast + switch",
      "SM-5000 mute A switch", "SM-5000 mute B switch"]) expect(labels).toContain(label);
    expect(new Set(labels).size).toBe(labels.length);
    expect(new Set(FRONT_PANEL.map((h) => h.id)).size).toBe(FRONT_PANEL.length);
  });

  it("never lets one highlight cover part of another, except an inner knob inside its outer ring", () => {
    type H = (typeof FRONT_PANEL)[number];
    const inside = (h: H, x: number, y: number) => {
      const [bx, by, w, hh] = h.box;
      if (x <= bx || y <= by || x >= bx + w || y >= by + hh) return false;
      return !h.shape || ((x - bx - w / 2) / (w / 2)) ** 2 + ((y - by - hh / 2) / (hh / 2)) ** 2 < 1;
    };
    const clashes: string[] = [];
    FRONT_PANEL.forEach((a, i) => FRONT_PANEL.slice(i + 1).forEach((b) => {
      if (a.shape === "ring" && b.shape === "round" && b.box[0] >= a.box[0] && b.box[1] >= a.box[1]
        && b.box[0] + b.box[2] <= a.box[0] + a.box[2] && b.box[1] + b.box[3] <= a.box[1] + a.box[3]) return; // drawn on top
      for (let x = a.box[0]; x < a.box[0] + a.box[2]; x += 0.1) {
        for (let y = a.box[1]; y < a.box[1] + a.box[3]; y += 0.2) {
          if (inside(a, x, y) && inside(b, x, y)) { clashes.push(`${a.id} / ${b.id}`); return; }
        }
      }
    }));
    expect(clashes).toEqual([]);
  });

  it("can be zoomed, for the small controls", () => {
    at("/", <FrontPanel />, "/");
    expect(screen.getByRole("button", { name: "Zoom in" })).toBeInTheDocument();
  });

  it("shows the site's note on the manual's misprinted VFO-B DNF description", async () => {
    const { container } = at("/", <FrontPanel />, "/");
    fireEvent.click(screen.getByRole("button", { name: "VFO-B DNF switch" }));
    await waitFor(() => expect(container.querySelector(".feature [aria-busy]")).toBeNull(), { timeout: 5000 });
    const excerptText = container.querySelector(".feature-excerpt")!.textContent;
    expect(excerptText).toContain("This button toggles the VFO-A Receiver Digital Notch Filter"); // as printed
    expect(excerptText).toContain("VFO-B");
    expect(excerptText).toContain("not part of the printed text");
  });

  it("opens the manual's description of a control, cited and linked", async () => {
    const { container } = at("/", <FrontPanel />, "/");
    fireEvent.click(screen.getByRole("button", { name: "SPLIT switch" }));
    await waitFor(() => expect(container.querySelector(".feature [aria-busy]")).toBeNull(), { timeout: 5000 });
    const feature = container.querySelector(".feature")!;
    expect(feature.querySelectorAll(".feature-excerpt > *").length).toBeGreaterThan(0);
    expect(within(feature as HTMLElement).getByRole("link", { name: /Read it in the manual/ }))
      .toHaveAttribute("href", "/library/operating-manual/front-panel-controls-4#split-switch");
    expect(feature.querySelector(".feature-cite")?.textContent).toContain("Yaesu Musen Co., Ltd., FTDX5000 Series Operating Manual (EH036H207), p.");
  });
});

describe("search results", () => {
  it("cite the publication and link to the anchor", () => {
    at("/", <SearchResults q="roofing" hits={[{
      chunkId: "operating-manual/vrf-roofing-filters#5", docId: "operating-manual/vrf-roofing-filters", title: "FTDX5000 Operating Manual — VRF and Roofing Filters",
      url: "/library/operating-manual/vrf-roofing-filters", anchor: "r-flt-roofing-filters", heading: ["FTDX5000 Operating Manual — VRF and Roofing Filters", "R.FLT (Roofing Filters)"],
      pages: [56], snippet: "Narrow-band Roofing Filters…", authorName: "Yaesu Musen Co., Ltd.", authority: "official", source: "manual",
      collection: "operating-manual", containerTitle: "FTDX5000 Series Operating Manual (EH036H207)", containerUrl: "/library/operating-manual",
    }]} />, "/");
    const item = screen.getByRole("listitem");
    expect(within(item).getByRole("link")).toHaveAttribute("href", "/library/operating-manual/vrf-roofing-filters#r-flt-roofing-filters");
    expect(item.querySelector(".result-section")?.textContent).toBe("VRF and Roofing Filters");
    expect(item.querySelector("cite")?.textContent).toBe("Yaesu Musen Co., Ltd., FTDX5000 Series Operating Manual (EH036H207), p. 56");
  });
});

describe("ask answers", () => {
  const source = { title: "FTDX5000 CAT Reference — Control Command", heading: ["FTDX5000 CAT Reference — Control Command", "Terminator"],
    url: "/library/cat-reference/control-command", anchor: "terminator", pages: [2], authorName: "Yaesu Musen Co., Ltd.", authority: "official" as const,
    containerTitle: "FTDX5000 Series CAT Operation Reference Book (1907-D)", containerUrl: "/library/cat-reference" };
  it("number each citation and link it to its source, naming the author and publication", () => {
    const { container } = at("/ask", <AskAnswer question="q" result={{ kind: "answer", status: "answered",
      segments: [{ text: "End with a semicolon.", cites: [0] }, { text: " That is all.", cites: [] }], sources: [source] }} />, "/ask");
    expect(container.querySelector(".answer-text")?.textContent).toBe("End with a semicolon.[1] That is all.");
    expect(container.querySelector("a.cite")?.getAttribute("href")).toBe("#source-1");
    const li = container.querySelector("#source-1")!;
    expect(li.querySelector("a")?.getAttribute("href")).toBe("/library/cat-reference/control-command#terminator");
    expect(li.textContent).toContain("Yaesu Musen Co., Ltd., FTDX5000 Series CAT Operation Reference Book (1907-D), p. 2");
  });
  it("render the answer's Markdown as elements, keeping citations in place", () => {
    const { container } = at("/ask", <AskAnswer question="q" result={{ kind: "answer", status: "answered", sources: [source],
      segments: [
        { text: "Use the **SM** command.\n\n- Main: send `SM0;`", cites: [0] },
        { text: "\n- Sub: send `SM1;`\n\n| P1 | Meter |\n|---|---|\n| 0 | Main |\n\nDone <b>x</b>.", cites: [] },
      ] }} />, "/ask");
    const text = container.querySelector(".answer-text")!;
    expect(text.querySelector("p strong")?.textContent).toBe("SM");
    expect([...text.querySelectorAll("ul li")].map((li) => li.textContent)).toEqual(["Main: send SM0;[1]", "Sub: send SM1;"]);
    expect(text.querySelector("li code")?.textContent).toBe("SM0;");
    expect(text.querySelector("th")?.textContent).toBe("P1");
    expect(text.querySelector("td")?.textContent).toBe("0");
    expect(text.querySelector("b")).toBeNull();
    expect(text.textContent).not.toContain("**");
  });
  it("say so when nothing relevant was found", () => {
    at("/ask", <AskAnswer question="zz" result={{ kind: "no_passages" }} />, "/ask");
    expect(screen.getByText(/Nothing in the sources/)).toBeInTheDocument();
  });
});

describe("parts", () => {
  const loaded = (container: HTMLElement) => waitFor(() => expect(container.querySelector("[aria-busy]")).toBeNull(), { timeout: 10_000 });
  const SOURCE = "Vertex Standard Co., Ltd., FTDX5000 Series Technical Supplement (EH036H90C)";

  it("show what a part is, mark its square on the drawing, and cite the pages", async () => {
    const { container } = at("/parts/trx/Q1010", <PartPage />, "parts/:unit/:ref");
    await loaded(container);
    expect(container.querySelector("h1")?.textContent).toBe("Q1010 transistor");
    expect(container.querySelector(".part-facts")?.textContent).toContain("G3070298");
    expect(container.querySelector(".part-square")).not.toBeNull();
    expect(container.querySelector(".drawing img")?.getAttribute("src")).toBe("/library/technical-supplement/layouts/p055.png");
    expect(screen.getAllByRole("button", { name: /^Side A/ })).toHaveLength(3);
    expect(container.querySelector(".attribution")?.textContent).toContain(`${SOURCE}, parts list p. 71; layout drawings pp. 47, 51, 55.`);
  });

  it("say when a board's squares cannot be placed", async () => {
    const { PARTS_LISTS } = await import("@ftdx5000/library/parts-data");
    const row = PARTS_LISTS.find((l) => l.id.endsWith("parts-tuner"))!.parts.find((p) => p.grid)!;
    const { container } = at(`/parts/tuner/${row.ref}`, <PartPage />, "parts/:unit/:ref");
    await loaded(container);
    expect(container.querySelector(".part-square")).toBeNull();
    expect(container.querySelector(".part-where")?.textContent).toContain("No square is marked");
  });

  it("look up a reference typed loosely", async () => {
    const { container } = at("/parts?q=q%201010", <PartsPage />, "parts");
    await loaded(container);
    expect(container.querySelector(".part-matches a")?.getAttribute("href")).toBe("/parts/trx/Q1010");
  });

  it("give each reference in a unit's list an anchor, as search results link to it", async () => {
    const { container } = at("/parts/enc", <PartsUnitPage />, "parts/:unit");
    await loaded(container);
    const ids = [...container.querySelectorAll("tbody tr[id]")].map((r) => r.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("link each unit's list to its circuit diagram, which exists", async () => {
    const { PARTS_LISTS } = await import("@ftdx5000/library/parts-data");
    for (const l of PARTS_LISTS) {
      for (const kind of ["circuit", "layout"]) {
        const id = `${l.collection}/${kind}-${boardSlug(unitOf(l))}`;
        expect(LIBRARY.some((s) => s.id === id), id).toBe(true);
      }
    }
    const { container } = at("/parts/enc", <PartsUnitPage />, "parts/:unit");
    await loaded(container);
    expect(screen.getByRole("link", { name: "Circuit diagram" })).toHaveAttribute("href", "/library/technical-supplement/circuit-enc");
    expect(screen.getByRole("link", { name: "Parts layout" })).toHaveAttribute("href", "/library/technical-supplement/layout-enc");
  });

  it("keep the amplifier's boards apart from the transceiver's of the same name, with their own manual", async () => {
    const { container } = at("/parts/vl-1000-cntl/C1001", <PartPage />, "parts/:unit/:ref");
    await loaded(container);
    expect(container.querySelector("h1")?.textContent).toBe("C1001 capacitor");
    expect(container.querySelector(".drawing img")?.getAttribute("src")).toMatch(/^\/library\/vl-1000-supplement\/figures\/drawing-p0\d\d\.png$/);
    expect(screen.getByRole("button", { name: "p. 25, lot 1" })).toBeInTheDocument();
    expect(container.querySelector(".attribution")?.textContent).toContain("VL-1000 Technical Supplement (E08979100), parts list p. 31;");
    expect(container.querySelector(".breadcrumb")?.textContent).toContain("VL-1000 CNTL Unit");
  });

  it("list the amplifier's boards under its own name", async () => {
    const { container } = at("/parts", <PartsPage />, "parts");
    await loaded(container);
    expect(screen.getByRole("heading", { name: "VL-1000 board units" })).toBeInTheDocument();
    expect(container.querySelector('a[href="/parts/vl-1000-cntl"]')).not.toBeNull();
    expect([...container.querySelectorAll(".attribution")].map((a) => a.textContent).join()).toContain("VL-1000 Technical Supplement");
  });

  it("name the DMU-2000's boards as its own, and show their layout drawing", async () => {
    const { container } = at("/parts/dmu-2000-sw/S9951", <PartPage />, "parts/:unit/:ref");
    await loaded(container);
    expect(container.querySelector(".breadcrumb")?.textContent).toContain("DMU-2000 SW Unit");
    expect(container.querySelector(".drawing img")?.getAttribute("src")).toBe("/library/dmu-2000-supplement/figures/drawing-p015.png");
  });

  it("are offered above the search results for a reference", async () => {
    const { container } = at("/search?q=Q1010", <PartHits q="Q1010" />, "search");
    await waitFor(() => expect(container.querySelector(".part-matches a")?.getAttribute("href")).toBe("/parts/trx/Q1010"), { timeout: 10_000 });
  });
});
