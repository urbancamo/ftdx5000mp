import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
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
});
