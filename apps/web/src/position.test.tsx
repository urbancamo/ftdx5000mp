import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { linkText } from "@ftdx5000/corpus";
import { LIBRARY } from "@ftdx5000/library";
import { SectionPage } from "./pages/SectionPage";

const SECTION = "/library/operating-manual/front-panel-controls-1";

describe("the reading position", () => {
  let scrollTo: ReturnType<typeof vi.fn>;
  let scrolledTo: string[];

  beforeEach(() => {
    scrollTo = vi.fn();
    scrolledTo = [];
    window.scrollTo = scrollTo as unknown as typeof window.scrollTo;
    Element.prototype.scrollIntoView = function (this: Element) { scrolledTo.push(this.id); };
    scrollY(0);
  });

  const openAt = async (path: string) => render(<RouterProvider router={createMemoryRouter(
    [{ path: "library/:pub/:slug", element: <SectionPage /> }], { initialEntries: [path] },
  )} />);

  const scrollY = (y: number) => Object.defineProperty(window, "scrollY", { configurable: true, value: y });

  async function open(path: string) {
    const router = createMemoryRouter(
      [{ path: "library/:pub/:slug", element: <SectionPage /> }, { path: "*", element: <p>elsewhere</p> }],
      { initialEntries: [path] },
    );
    const view = render(<RouterProvider router={router} />);
    const shown = () => waitFor(() => expect(view.container.querySelector("#cat-indicator")).not.toBeNull(), { timeout: 5000 });
    const go = (to: string | number) => act(async () => { await router.navigate(to as string); });
    await shown();
    return { ...view, shown, go };
  }

  it("returns to the reading position on Back", async () => {
    const { shown, go } = await open(SECTION);
    scrollY(1435);
    fireEvent.scroll(window);
    await go("/ref/menu/143");
    scrollTo.mockClear();
    await go(-1);
    await shown();
    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith(0, 1435));
  });

  it("starts a new visit at the top, or at the heading asked for", async () => {
    const { shown, go } = await open(SECTION);
    scrollY(900);
    fireEvent.scroll(window);
    await go("/ref/menu/143");
    scrollTo.mockClear();
    await go(SECTION);
    await shown();
    await waitFor(() => expect(scrollTo).toHaveBeenLastCalledWith(0, 0));
    await go(`${SECTION}#cat-indicator`);
    expect(scrolledTo.at(-1)).toBe("cat-indicator");
  });

  it("scrolls again when the same anchor is followed twice", async () => {
    const { go } = await open(SECTION);
    await go(`${SECTION}#phones-jack`);
    await go(`${SECTION}#phones-jack`);
    expect(scrolledTo.filter((id) => id === "phones-jack")).toHaveLength(2);
  });

  it("marks where each printed page begins", async () => {
    const { container } = await openAt("/library/operating-manual/basic-operation");
    const section = LIBRARY.find((x) => x.id === "operating-manual/basic-operation")!;
    const pages = [...new Set(section.blocks.map((b) => b.page))];
    await waitFor(() => expect(container.querySelectorAll(".page-start").length).toBeGreaterThan(0), { timeout: 5000 });
    expect([...container.querySelectorAll(".page-start")].map((e) => e.id)).toEqual(pages.map((n) => `page-${n}`));
    // The anchor sits just before the first block of its page.
    const first = section.blocks.find((b) => b.page === 39)!;
    expect(container.querySelector("#page-39")!.nextElementSibling!.textContent).toContain(
      linkText(first.type === "heading" || first.type === "p" ? first.text : first.type === "list" ? first.items[0]! : ""));
  });

  it("opens at the top when the section has no such page", async () => {
    const { container } = await openAt(`${SECTION}#page-999`);
    await waitFor(() => expect(container.querySelector("#cat-indicator")).not.toBeNull(), { timeout: 5000 });
    expect(scrollTo).toHaveBeenLastCalledWith(0, 0);
    expect(scrolledTo).toEqual([]);
  });

  it("jumps to a heading from its own # link every time", async () => {
    const { container } = await open(SECTION);
    const hashLink = container.querySelector<HTMLAnchorElement>("#phones-jack a.anchor")!;
    await act(async () => { fireEvent.click(hashLink); });
    await act(async () => { fireEvent.click(hashLink); });
    expect(scrolledTo.filter((id) => id === "phones-jack")).toHaveLength(2);
  });

  it("reserves each figure’s space, so a jump is not moved when the pictures arrive", async () => {
    const { container } = await openAt("/library/operating-manual/installation-connections");
    await waitFor(() => expect(container.querySelector("figure img")).not.toBeNull(), { timeout: 5000 });
    // antenna-power-connections: crop box 408 × 471 points, cut at 200 dpi.
    const img = container.querySelector("figure img")!;
    expect(img).toHaveAttribute("width", "1133");
    expect(img).toHaveAttribute("height", "1308");
  });

  it("hands scroll restoring back to the browser on leaving a section", async () => {
    window.history.scrollRestoration = "auto";
    const { go } = await open(SECTION);
    expect(window.history.scrollRestoration).toBe("manual");
    await go("/ref/menu/143"); // any page that is not a section: the browser looks after its place on Back
    expect(window.history.scrollRestoration).toBe("auto");
  });
});
