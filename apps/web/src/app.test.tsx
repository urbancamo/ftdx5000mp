import { render, screen, waitFor, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { MANUAL, slugOf } from "@ftdx5000/manual";
import { SectionPage } from "./pages/SectionPage";
import { TableOfContents } from "./Layout";
import { SearchResults } from "./pages/SearchPage";
import { AskAnswer } from "./pages/AskPage";
import { BlockView } from "./manual/Blocks";
import { pageRange } from "./manual/citation";

const at = (path: string, element: React.ReactNode, route = "manual/:slug") =>
  render(<RouterProvider router={createMemoryRouter([{ path: route, element }, { path: "*", element }], { initialEntries: [path] })} />);

describe("section pages", () => {
  it("renders every section without error, with its title, pages and attribution", async () => {
    for (const s of MANUAL) {
      const { unmount, container } = at(`/manual/${slugOf(s)}`, <SectionPage />);
      await waitFor(() => expect(container.querySelector("[aria-busy]")).toBeNull());
      expect(container.querySelectorAll(".prose > :not(nav, h1, .meta, footer)").length).toBeGreaterThan(0);
      expect(container.querySelector("h1")?.textContent).toBe(s.attribution.title.replace(/^FTDX5000 Operating Manual — /, ""));
      expect(container.querySelector(".attribution")?.textContent).toContain("Yaesu Musen Co., Ltd.");
      expect(container.querySelector(".meta")?.textContent).toContain(pageRange(s.pages));
      unmount();
    }
  }, 30_000); // 58 sections, each loaded on demand

  it("renders the menu table with all its rows", async () => {
    const { container } = at("/manual/menu-items-052-177", <SectionPage />);
    await waitFor(() => expect(container.querySelector("tbody")).not.toBeNull());
    expect(container.querySelectorAll("tbody tr")).toHaveLength(126);
  });

  it("shows not found for an unknown section", () => {
    at("/manual/no-such-section", <SectionPage />);
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
  });
});

describe("table of contents", () => {
  it("links every section exactly once", () => {
    const { container } = at("/", <TableOfContents />, "/");
    const hrefs = [...container.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(MANUAL.map((s) => `/manual/${slugOf(s)}`));
  });
});

describe("blocks", () => {
  it("renders inline markup as elements, never as HTML", () => {
    const { container } = render(<BlockView block={{ type: "p", text: "Press **[MENU]**, see `MONI` <script>x</script>" }} />);
    expect(container.querySelector("strong")?.textContent).toBe("[MENU]");
    expect(container.querySelector("kbd")?.textContent).toBe("MONI");
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain("<script>x</script>");
  });

  it("continues numbered lists from their start", () => {
    const { container } = render(<BlockView block={{ type: "list", ordered: true, start: 4, items: ["a"] }} />);
    expect(container.querySelector("ol")?.getAttribute("start")).toBe("4");
  });
});

describe("search results", () => {
  it("cite the source and link to the anchor", () => {
    at("/", <SearchResults q="roofing" hits={[{
      chunkId: "manual/vrf-roofing-filters#5", docId: "manual/vrf-roofing-filters", title: "FTDX5000 Operating Manual — VRF and Roofing Filters",
      url: "/manual/vrf-roofing-filters", anchor: "r-flt-roofing-filters", heading: ["FTDX5000 Operating Manual — VRF and Roofing Filters", "R.FLT (Roofing Filters)"],
      pages: [56], snippet: "Narrow-band Roofing Filters…", authorName: "Yaesu Musen Co., Ltd.", authority: "official", source: "manual",
    }]} />, "/");
    const item = screen.getByRole("listitem");
    expect(within(item).getByRole("link")).toHaveAttribute("href", "/manual/vrf-roofing-filters#r-flt-roofing-filters");
    expect(item.querySelector("cite")?.textContent).toBe("Yaesu Musen Co., Ltd., FTDX5000 Series Operating Manual (EH036H207), p. 56");
  });
});

describe("ask answers", () => {
  const source = { title: "FTDX5000 Operating Manual — Grounding", heading: ["FTDX5000 Operating Manual — Grounding", "Grounding"], url: "/manual/grounding",
    anchor: "grounding", pages: [9], authorName: "Yaesu Musen Co., Ltd.", authority: "official" as const };
  it("number each citation and link it to its source, naming the author", () => {
    const { container } = at("/ask", <AskAnswer question="q" result={{ kind: "answer", status: "answered",
      segments: [{ text: "Use braid.", cites: [0] }, { text: " Keep it short.", cites: [] }], sources: [source] }} />, "/ask");
    expect(container.querySelector(".answer-text")?.textContent).toBe("Use braid.[1] Keep it short.");
    expect(container.querySelector("a.cite")?.getAttribute("href")).toBe("#source-1");
    const li = container.querySelector("#source-1")!;
    expect(li.querySelector("a")?.getAttribute("href")).toBe("/manual/grounding#grounding");
    expect(li.textContent).toContain("Yaesu Musen Co., Ltd.");
    expect(li.textContent).toContain("p. 9");
  });
  it("say so when nothing relevant was found", () => {
    at("/ask", <AskAnswer question="zz" result={{ kind: "no_passages" }} />, "/ask");
    expect(screen.getByText(/Nothing in the sources/)).toBeInTheDocument();
  });
});
