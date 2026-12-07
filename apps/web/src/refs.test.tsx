import { render, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { Inline } from "./library/Inline";
import { SectionPage } from "./pages/SectionPage";

// The record loads normally unless a test says it cannot.
const record = vi.hoisted(() => ({ fails: false }));
vi.mock("@ftdx5000/library/links", async (original) => {
  const real = await original<typeof import("@ftdx5000/library/links")>();
  return { ...real, loadSectionLinks: (id: string) => (record.fails ? Promise.reject(new Error("offline")) : real.loadSectionLinks(id)) };
});

const at = (path: string, element: React.ReactNode, route = "library/:pub/:slug") => {
  const router = createMemoryRouter([{ path: route, element }, { path: "*", element }], { initialEntries: [path] });
  return { router, ...render(<RouterProvider router={router} />) };
};
const inRouter = (element: React.ReactNode) => at("/", element, "/");

const TEXT = "item “**143 TUN DIAL STP**”.";
const SPAN = { start: 6, end: 22, text: "143 TUN DIAL STP", to: "menu/143" };

describe("links in the text", () => {
  afterEach(() => { record.fails = false; });

  it("links a menu item inside bold text without changing the words", () => {
    const { container } = inRouter(<Inline text={TEXT} links={[SPAN]} />);
    expect(container.querySelector("strong a.ref")).toHaveAttribute("href", "/ref/menu/143");
    expect(container.textContent).toBe("item “143 TUN DIAL STP”.");
  });

  it("draws plain text when the record does not fit", () => {
    const { container } = inRouter(<Inline text={TEXT} links={[{ ...SPAN, text: "something else" }]} />);
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).toBe("item “143 TUN DIAL STP”.");
  });

  it("draws two links in one run of text", () => {
    const { container } = inRouter(<Inline text="a 143 b 144 c" links={[
      { start: 8, end: 11, text: "144", to: "menu/144" }, { start: 2, end: 5, text: "143", to: "menu/143" },
    ]} />);
    expect([...container.querySelectorAll("a")].map((a) => a.textContent)).toEqual(["143", "144"]);
    expect(container.textContent).toBe("a 143 b 144 c");
  });

  it("shows the links on a section page", async () => {
    const { container } = at("/library/operating-manual/menu-groups-5", <SectionPage />);
    await waitFor(() => expect(container.querySelector('a.ref[href="/ref/menu/143"]')).not.toBeNull(), { timeout: 5000 });
  });

  it("still reads when the record cannot be loaded", async () => {
    record.fails = true;
    const { container } = at("/library/operating-manual/menu-groups-5", <SectionPage />);
    await waitFor(() => expect(container.querySelector("#menu-143")).not.toBeNull(), { timeout: 5000 });
    expect(container.querySelector("a.ref")).toBeNull();
  });
});
