import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";
import { ZoomView } from "./library/ZoomView";
import { BlockView } from "./library/Blocks";
import { PartPage } from "./pages/PartPage";

const frame = (c: HTMLElement) => c.querySelector<HTMLElement>(".drawing")!;
const width = (c: HTMLElement) => c.querySelector<HTMLElement>(".drawing-sheet")!.style.width;
const button = (name: string) => screen.getByRole("button", { name });

/** jsdom lays nothing out: give the frame and picture sizes, and a scroll position that holds. */
function sizes(c: HTMLElement, { frameWidth = 800, maxHeight = 600, natural = [3600, 2400] } = {}) {
  const box = frame(c);
  box.style.maxHeight = `${maxHeight}px`;
  Object.defineProperty(box, "clientWidth", { configurable: true, value: frameWidth });
  Object.defineProperty(box, "clientHeight", { configurable: true, value: maxHeight });
  for (const key of ["scrollLeft", "scrollTop"]) Object.defineProperty(box, key, { configurable: true, writable: true, value: 0 });
  const img = c.querySelector("img")!;
  Object.defineProperty(img, "naturalWidth", { configurable: true, value: natural[0] });
  Object.defineProperty(img, "naturalHeight", { configurable: true, value: natural[1] });
  return box;
}

const view = (start?: number) => render(<ZoomView src="/x.png" alt="A drawing" start={start} whole="Whole board" />);

describe("the zoom viewer", () => {
  it("zooms in and out by button, no further out than the whole drawing", () => {
    const { container } = view(3);
    expect(width(container)).toBe("300%");
    fireEvent.click(button("Zoom in"));
    expect(width(container)).toBe("450%");
    for (let i = 0; i < 8; i++) fireEvent.click(button("Zoom out"));
    expect(width(container)).toBe("100%");
    fireEvent.click(button("Zoom in"));
    fireEvent.click(button("Whole board"));
    expect(width(container)).toBe("100%");
  });

  it("stops at twice the picture’s full resolution", () => {
    const { container } = view(3);
    sizes(container);
    for (let i = 0; i < 12; i++) fireEvent.click(button("Zoom in"));
    expect(width(container)).toBe("900%"); // 2 × 3600 / 800
  });

  it("leaves room for the frame’s border when fitting", () => {
    const { container } = view();
    sizes(container, { natural: [1800, 2700], maxHeight: 604 });
    frame(container).style.border = "2px solid black";
    fireEvent.load(container.querySelector("img")!);
    expect(width(container)).toBe("50%");
  });

  it("fits a tall drawing entirely", () => {
    const { container } = view();
    sizes(container, { natural: [1800, 2700] }); // 800 wide would be 1200 tall, twice the frame
    fireEvent.load(container.querySelector("img")!);
    expect(width(container)).toBe("50%");
  });

  it("takes +, − and 0 from the keyboard", () => {
    const { container } = view(2);
    fireEvent.keyDown(frame(container), { key: "+" });
    expect(width(container)).toBe("300%");
    fireEvent.keyDown(frame(container), { key: "-" });
    expect(width(container)).toBe("200%");
    fireEvent.keyDown(frame(container), { key: "0" });
    expect(width(container)).toBe("100%");
    expect(frame(container)).toHaveAttribute("tabindex", "0");
  });

  it("zooms on ⌘ or Ctrl scroll, and leaves ordinary scrolling alone", () => {
    const { container } = view(2);
    expect(fireEvent.wheel(frame(container), { deltaY: -100 })).toBe(true);
    expect(width(container)).toBe("200%");
    expect(fireEvent.wheel(frame(container), { deltaY: -100, ctrlKey: true })).toBe(false);
    expect(parseFloat(width(container))).toBeGreaterThan(200);
    fireEvent.wheel(frame(container), { deltaY: 100, metaKey: true });
    expect(parseFloat(width(container))).toBeCloseTo(200, 0);
  });

  it("zooms towards the pointer", () => {
    const { container } = view(2);
    const box = sizes(container);
    box.scrollLeft = 100;
    box.scrollTop = 50;
    fireEvent.wheel(box, { deltaY: -100, ctrlKey: true, clientX: 200, clientY: 100 });
    const ratio = parseFloat(width(container)) / 200;
    expect(box.scrollLeft).toBeCloseTo((100 + 200) * ratio - 200, 0);
    expect(box.scrollTop).toBeCloseTo((50 + 100) * ratio - 100, 0);
  });

  it("zooms by pinching, and one finger is left to scroll", () => {
    const { container } = view(2);
    const touches = (...x: number[]) => ({ touches: x.map((clientX) => ({ clientX, clientY: 0 })) });
    fireEvent.touchStart(frame(container), touches(0, 100));
    expect(fireEvent.touchMove(frame(container), touches(0, 200))).toBe(false);
    expect(width(container)).toBe("400%");
    fireEvent.touchEnd(frame(container), touches());
    expect(fireEvent.touchMove(frame(container), touches(50))).toBe(true);
    expect(width(container)).toBe("400%");
  });

  it("is moved by dragging", () => {
    const { container } = view(2);
    const box = sizes(container);
    box.scrollLeft = 300;
    box.scrollTop = 300;
    fireEvent.mouseDown(box, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.mouseMove(window, { clientX: 150, clientY: 80 });
    expect([box.scrollLeft, box.scrollTop]).toEqual([250, 320]);
    fireEvent.mouseUp(window);
    fireEvent.mouseMove(window, { clientX: 400, clientY: 400 });
    expect([box.scrollLeft, box.scrollTop]).toEqual([250, 320]);
  });
});

describe("a part’s drawing", () => {
  it("opens close up with its square, and can be zoomed further and re-centred", async () => {
    const router = createMemoryRouter([{ path: "parts/:unit/:ref", element: <PartPage /> }], { initialEntries: ["/parts/trx/Q1010"] });
    const { container } = render(<RouterProvider router={router} />);
    await waitFor(() => expect(container.querySelector(".part-square")).not.toBeNull(), { timeout: 10_000 });
    expect(width(container)).toBe("300%");
    fireEvent.click(button("Zoom in"));
    expect(width(container)).toBe("450%");
    expect(container.querySelector(".drawing-sheet .part-square")).not.toBeNull();
    expect(button("Centre on square")).toBeInTheDocument();
    // Another drawing starts afresh.
    fireEvent.click(screen.getAllByRole("button", { name: /^Side A/ })[1]!);
    expect(width(container)).toBe("300%");
  });
});

describe("a drawing with no square marked", () => {
  it("opens on the whole board", async () => {
    const router = createMemoryRouter([{ path: "parts/:unit/:ref", element: <PartPage /> }], { initialEntries: ["/parts/vrf/C2005"] });
    const { container } = render(<RouterProvider router={router} />);
    await waitFor(() => expect(container.querySelector(".drawing")).not.toBeNull(), { timeout: 10_000 });
    expect(container.querySelector(".part-square")).toBeNull();
    expect(width(container)).toBe("100%");
    expect(screen.queryByRole("button", { name: "Centre on square" })).toBeNull();
  });
});

describe("a figure", () => {
  const block = { type: "figure", src: "figures/a.png", alt: "Test points", page: 18 } as const;
  const supplement = () => render(<BlockView block={block} base="/library/technical-supplement/" />);

  it("of the service manual opens full screen in the viewer, and closes", () => {
    const { container } = supplement();
    const link = container.querySelector("figure > a")!;
    expect(screen.queryByRole("dialog")).toBeNull();
    const focus = vi.spyOn(link as HTMLElement, "focus").mockImplementation(function (this: HTMLElement) {
      if (!document.querySelector("dialog[open]")) HTMLElement.prototype.focus.apply(this);
    });
    expect(fireEvent.click(link)).toBe(false);
    const dialog = screen.getByRole("dialog", { name: "Test points" });
    expect(dialog.querySelector(".drawing img")).toHaveAttribute("src", "/library/technical-supplement/figures/a.png");
    fireEvent.click(button("Close"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(link);
    fireEvent.click(link);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(link);
    focus.mockRestore();
  });

  it("can still be opened in a new tab", () => {
    const { container } = supplement();
    const link = container.querySelector("figure > a")!;
    expect(link).toHaveAttribute("target", "_blank");
    fireEvent.click(link, { ctrlKey: true });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("of another publication is as before", () => {
    const { container } = render(<BlockView block={block} base="/library/operating-manual/" />);
    fireEvent.click(container.querySelector("figure > a")!);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
