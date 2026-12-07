import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RefLink } from "./library/RefLink";
import { createMemoryRouter, RouterProvider } from "react-router";
import { Inline } from "./library/Inline";
import { SectionPage } from "./pages/SectionPage";
import { RefPage } from "./pages/RefPage";
import { routes } from "./router";

// The record loads normally unless a test says it cannot.
const record = vi.hoisted(() => ({ fails: false, entriesFail: false }));
vi.mock("@ftdx5000/library/links", async (original) => {
  const real = await original<typeof import("@ftdx5000/library/links")>();
  const offline = () => Promise.reject(new Error("offline"));
  return {
    ...real,
    loadSectionLinks: (id: string) => (record.fails ? offline() : real.loadSectionLinks(id)),
    loadRefEntries: () => (record.entriesFail ? offline() : real.loadRefEntries()),
  };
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

const NOTE = "The manual prints 142; the item with this name is 143 (site note).";
const word = () => inRouter(<p>See <RefLink span={{ ...SPAN, note: NOTE }}>143 TUN DIAL STP</RefLink>.</p>);

describe("the summary of a linked item", () => {
  it("opens on focus with the item, its note and what there is, and closes on Escape", async () => {
    const { container } = word();
    const link = container.querySelector("a.ref")!;
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.focus(link);
    const dialog = await screen.findByRole("dialog", { name: "Menu item 143 · TUN DIAL STP" }, { timeout: 5000 });
    expect(dialog).toHaveTextContent(NOTE);
    expect(dialog).toHaveTextContent("Description · Menu list entry");
    expect(dialog).toHaveTextContent(/Mentioned in \d+ sections?/);
    expect(screen.getByRole("link", { name: "Everything about this item" })).toHaveAttribute("href", "/ref/menu/143");
    fireEvent.keyDown(link, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("returns focus to the word when Escape is pressed inside the summary", () => {
    const { container } = word();
    const link = container.querySelector<HTMLAnchorElement>("a.ref")!;
    act(() => link.focus());
    const onward = screen.getByRole("link", { name: "Everything about this item" });
    act(() => onward.focus());
    fireEvent.keyDown(onward, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it("opens only when the mouse rests on the word, and survives a brief slip off it", () => {
    vi.useFakeTimers();
    try {
      const { container } = word();
      const wrap = container.querySelector(".ref-wrap")!;
      const over = () => fireEvent.pointerOver(wrap, { pointerType: "mouse" });
      const out = () => fireEvent.pointerOut(wrap, { pointerType: "mouse" });
      const wait = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });
      over(); wait(100);
      expect(screen.queryByRole("dialog")).toBeNull();
      out(); wait(1000);
      expect(screen.queryByRole("dialog")).toBeNull(); // passing over it is not asking
      over(); wait(400);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      out(); wait(50);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      over(); wait(1000);
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      out(); wait(400);
      expect(screen.queryByRole("dialog")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("sits beside a word in a table, so the rows below stay clear", () => {
    const rect = (left: number, top: number, width: number, height: number) =>
      ({ left, top, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({}) });
    const spy = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      return this.classList.contains("ref-summary") ? rect(0, 0, 320, 160) : rect(100, 50, 40, 20);
    });
    Object.defineProperty(document.documentElement, "clientWidth", { configurable: true, value: 1024 });
    try {
      const { container } = inRouter(<table><tbody><tr><td><RefLink span={SPAN}>143</RefLink></td></tr></tbody></table>);
      fireEvent.focus(container.querySelector("a.ref")!);
      const style = screen.getByRole("dialog").getAttribute("style");
      expect(style).toContain("--ref-left: 140px");
      expect(style).toContain("--ref-top: 50px");
    } finally {
      spy.mockRestore();
      delete (document.documentElement as { clientWidth?: number }).clientWidth;
    }
  });

  it("opens on a touch tap without leaving the page, and closes on a tap elsewhere", () => {
    const { container, router } = word();
    const link = container.querySelector("a.ref")!;
    fireEvent.pointerDown(link, { pointerType: "touch" });
    fireEvent.click(link);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
    fireEvent.pointerDown(document.body, { pointerType: "touch" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each(["mouse", "keyboard"])("follows the link on %s activation", async (how) => {
    const { container, router } = word();
    const link = container.querySelector("a.ref")!;
    if (how === "mouse") fireEvent.pointerDown(link, { pointerType: "mouse" });
    fireEvent.click(link);
    await waitFor(() => expect(router.state.location.pathname).toBe("/ref/menu/143"));
  });
});

describe("the page that gathers an item", () => {
  const page = (path: string) => at(path, <RefPage />, "ref/:category/:id");

  it("gathers the description, menu list entry and mentions, each cited", async () => {
    const { container } = page("/ref/menu/143");
    await waitFor(() => expect(container.textContent).toContain("Setting of the Tuning Dial knob"), { timeout: 5000 });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Menu item 143: TUN DIAL STP");
    expect(document.title).toBe("Menu item 143: TUN DIAL STP");
    expect(screen.getByRole("heading", { name: "In the menu list" })).toBeInTheDocument();
    expect(container.querySelector("dl")).toHaveTextContent("1Hz / 5Hz / 10Hz");
    expect(container.querySelector('a[href="/library/operating-manual/menu-groups-5#menu-143"]')).not.toBeNull();
    expect(container.textContent!.match(/Yaesu Musen Co\., Ltd\./g)!.length).toBeGreaterThanOrEqual(2);
    expect(container.querySelector('.mentions a[href^="/library/operating-manual/front-panel-controls-4"]')).not.toBeNull();
    expect(container.querySelector("a.ref")).toBeNull();
  });

  it("has its route", () => {
    expect(routes[0]!.children!.map((r) => r.path)).toContain("ref/:category/:id");
  });

  it("shows the menu list’s footnote, and cites the table it is in", async () => {
    const { container } = page("/ref/menu/007");
    await waitFor(() => expect(container.querySelector("dl")).toHaveTextContent("Requires optional DMU-2000"), { timeout: 5000 });
    expect(container.querySelector('a[href="/library/operating-manual/menu-mode-using#table-p117"]')).not.toBeNull();
  });

  it("gives a menu list table the id its citations point at", async () => {
    const { container } = at("/library/operating-manual/menu-mode-using", <SectionPage />);
    await waitFor(() => expect(container.querySelector("#table-p117 table")).not.toBeNull(), { timeout: 5000 });
  });

  it("says it could not load, not that there is no such page, when the catalogue fails", async () => {
    record.entriesFail = true;
    page("/ref/menu/143");
    expect(await screen.findByRole("heading", { name: "Couldn’t load this page" }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Page not found" })).toBeNull();
    record.entriesFail = false;
  });

  it.each(["/ref/menu/999", "/ref/nothing/1"])("says Not found for %s", async (path) => {
    page(path);
    expect(await screen.findByRole("heading", { name: "Page not found" }, { timeout: 5000 })).toBeInTheDocument();
  });
});
