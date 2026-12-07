import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";

const STEP = 1.5;
type Point = { x: number; y: number };

/**
 * A picture in a scrolling frame that can be zoomed and moved. The zoom is the picture's width as a multiple of the
 * frame's, so whatever is laid over it in percentages (`children`) stays where it was put. Ordinary scrolling is left to
 * the browser; ⌘/Ctrl scroll, pinching, the buttons and + − 0 zoom.
 */
export function ZoomView({ src, alt, start, whole, centreOn, centreLabel, children }: {
  src: string; alt: string;
  /** The zoom to open at; the whole picture if not given. */
  start?: number;
  /** What the button that shows everything is called. */
  whole: string;
  /** Something laid over the picture to open on, and to come back to. */
  centreOn?: string; centreLabel?: string;
  children?: ReactNode;
}) {
  const [zoom, setZoom] = useState(start ?? 1);
  const frame = useRef<HTMLDivElement>(null);
  const wanted = useRef(zoom); // the latest zoom asked for, ahead of the next render
  const shown = useRef(zoom); // the zoom on screen
  const anchor = useRef<{ at: Point; left: number; top: number }>(undefined);
  const pinch = useRef<number>(undefined); // the fingers' distance apart, while pinching

  /** From the whole picture to twice its full resolution. Before it has a size, from fitting the width to ten times. */
  const limits = () => {
    const box = frame.current, img = box?.querySelector("img");
    if (!box?.clientWidth || !img?.naturalWidth) return { min: 1, max: 10 };
    const style = getComputedStyle(box);
    const most = parseFloat(style.maxHeight); // the border is part of it
    const tall = most ? most - (parseFloat(style.borderTopWidth) || 0) - (parseFloat(style.borderBottomWidth) || 0) : box.clientHeight;
    const min = tall ? Math.min(1, tall / ((box.clientWidth * img.naturalHeight) / img.naturalWidth)) : 1;
    return { min, max: Math.max(start ?? 1, 4, (2 * img.naturalWidth) / box.clientWidth) };
  };

  /** Zooms so that the point of the picture at `at` (from the frame's corner; its middle if not said) stays there. */
  const zoomTo = (next: number, at?: Point) => {
    const box = frame.current;
    if (!box) return;
    const { min, max } = limits();
    const to = Math.min(max, Math.max(min, next));
    if (to === wanted.current) return;
    wanted.current = to;
    anchor.current = {
      at: at ?? { x: box.clientWidth / 2, y: box.clientHeight / 2 },
      left: anchor.current?.left ?? box.scrollLeft, top: anchor.current?.top ?? box.scrollTop,
    };
    setZoom(to);
  };
  const by = (factor: number, at?: Point) => zoomTo(wanted.current * factor, at);

  useLayoutEffect(() => {
    const box = frame.current, held = anchor.current;
    const ratio = zoom / shown.current;
    shown.current = zoom;
    if (!box || !held) return;
    anchor.current = undefined;
    box.scrollLeft = (held.left + held.at.x) * ratio - held.at.x;
    box.scrollTop = (held.top + held.at.y) * ratio - held.at.y;
  }, [zoom]);

  /** Brings the marked place into the middle of the frame. */
  const centre = () => {
    const box = frame.current, mark = centreOn ? box?.querySelector<HTMLElement>(centreOn) : null;
    if (!box || !mark) return;
    box.scrollLeft = mark.offsetLeft + mark.offsetWidth / 2 - box.clientWidth / 2;
    box.scrollTop = mark.offsetTop + mark.offsetHeight / 2 - box.clientHeight / 2;
  };

  // Listened for directly: React's own listeners cannot stop the browser zooming the whole page instead.
  const handlers = useRef({ by });
  handlers.current = { by };
  useEffect(() => {
    const box = frame.current!;
    const from = (clientX: number, clientY: number): Point => {
      const r = box.getBoundingClientRect();
      return { x: clientX - r.left, y: clientY - r.top };
    };
    const apart = (t: TouchList) => Math.hypot(t[0]!.clientX - t[1]!.clientX, t[0]!.clientY - t[1]!.clientY);
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      // A trackpad pinch sends many small steps, a mouse wheel few large ones.
      handlers.current.by(Math.exp(-Math.max(-25, Math.min(25, e.deltaY)) / 100), from(e.clientX, e.clientY));
    };
    const touchStart = (e: TouchEvent) => { pinch.current = e.touches.length === 2 ? apart(e.touches) : undefined; };
    const touchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !pinch.current) return;
      e.preventDefault();
      const now = apart(e.touches), a = e.touches[0]!, b = e.touches[1]!;
      handlers.current.by(now / pinch.current, from((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2));
      pinch.current = now;
    };
    // Safari on a Mac reports a trackpad pinch only as these. On a phone the touches above have it.
    let last = 1;
    const gesture = (e: Event) => {
      e.preventDefault();
      const { scale = 1, clientX = 0, clientY = 0 } = e as Event & { scale?: number; clientX?: number; clientY?: number };
      if (e.type === "gesturechange" && !pinch.current) handlers.current.by(scale / last, from(clientX, clientY));
      last = e.type === "gesturestart" ? 1 : scale;
    };
    const listen = [["wheel", wheel], ["touchstart", touchStart], ["touchmove", touchMove], ["touchend", touchStart],
      ["gesturestart", gesture], ["gesturechange", gesture]] as [string, EventListener][];
    for (const [type, f] of listen) box.addEventListener(type, f, { passive: false });
    return () => { for (const [type, f] of listen) box.removeEventListener(type, f); };
  }, []);

  const drag = (e: MouseEvent) => {
    const box = frame.current!;
    if (e.button !== 0) return;
    e.preventDefault(); // otherwise the browser drags the picture itself
    box.focus({ preventScroll: true });
    let { clientX: x, clientY: y } = e;
    const move = (m: globalThis.MouseEvent) => {
      box.scrollLeft -= m.clientX - x;
      box.scrollTop -= m.clientY - y;
      x = m.clientX; y = m.clientY;
    };
    const up = () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
  };

  const keys = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // the browser's own zoom
    if (e.key === "+" || e.key === "=") by(STEP);
    else if (e.key === "-") by(1 / STEP);
    else if (e.key === "0") zoomTo(limits().min);
    else return;
    e.preventDefault();
  };

  return (
    <div className="zoom-view">
      <div className="chips zoom-controls" role="group" aria-label="Zoom">
        <button type="button" className="chip" aria-label="Zoom out" onClick={() => by(1 / STEP)}>−</button>
        <button type="button" className="chip" aria-label="Zoom in" onClick={() => by(STEP)}>+</button>
        <button type="button" className="chip" onClick={() => zoomTo(limits().min)}>{whole}</button>
        {centreOn && <button type="button" className="chip" onClick={centre}>{centreLabel}</button>}
      </div>
      <div className="drawing" ref={frame} tabIndex={0} role="group" aria-label={`${alt}: zoom with + and −, move with the arrow keys`}
        onMouseDown={drag} onKeyDown={keys}>
        <div className="drawing-sheet" style={{ width: `${Math.round(zoom * 10000) / 100}%` }}>
          <img src={src} alt={alt} draggable={false}
            onLoad={() => { if (start === undefined) zoomTo(limits().min); else centre(); }} />
          {children}
        </div>
      </div>
    </div>
  );
}
