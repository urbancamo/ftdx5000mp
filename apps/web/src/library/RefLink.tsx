import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import type { LinkSpan } from "@ftdx5000/corpus";
import { bareName, labelsOf } from "./refLabels";
import { useRefEntry } from "./useLinks";

/**
 * A name in the text that leads to what the library holds about it. Pointing at it (or focusing it) shows a summary;
 * where there is no hover, the first tap shows the summary and the summary holds the way on.
 */
export function RefLink({ span, children }: { span: LinkSpan; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const pointer = useRef<string>(""); // what pressed the link: "" for the keyboard
  const href = `/ref/${span.to}`;
  const inside = (node: EventTarget | null) => node instanceof Node && !!wrap.current?.contains(node);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Focus inside the summary goes back to the word, not to the top of the page when the summary goes.
      if (wrap.current?.contains(document.activeElement)) wrap.current.querySelector<HTMLAnchorElement>("a.ref")?.focus();
      setOpen(false);
    };
    const onPress = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [open]);

  return (
    <span
      ref={wrap}
      className="ref-wrap"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(false); }}
      // Only focus arriving from outside opens it, so that Escape followed by focus staying put leaves it closed.
      onFocus={(e) => { if (!inside(e.relatedTarget)) setOpen(true); }}
      onBlur={(e) => { if (!inside(e.relatedTarget)) setOpen(false); }}
    >
      <Link
        className="ref"
        to={href}
        onPointerDown={(e) => { pointer.current = e.pointerType; }}
        onClick={(e) => {
          if (pointer.current === "touch") { e.preventDefault(); setOpen(true); }
          pointer.current = "";
        }}
      >
        {children}
      </Link>
      {open && <Summary span={span} href={href} anchor={wrap} />}
    </span>
  );
}

function Summary({ span, href, anchor }: { span: LinkSpan; href: string; anchor: React.RefObject<HTMLSpanElement | null> }) {
  const entry = useRefEntry(span.to);
  const box = useRef<HTMLSpanElement>(null);
  const title = useId();
  const [at, setAt] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  // Under the word, or above it when there is no room below; kept inside the window, and following it as it scrolls.
  useLayoutEffect(() => {
    const place = () => {
      const word = anchor.current?.getBoundingClientRect();
      const size = box.current?.getBoundingClientRect();
      if (!word || !size) return;
      const below = word.bottom + size.height <= window.innerHeight;
      const top = below ? word.bottom : Math.max(8, word.top - size.height);
      const left = Math.max(8, Math.min(word.left, document.documentElement.clientWidth - size.width - 8));
      setAt((was) => (was.top === top && was.left === left ? was : { top, left }));
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [anchor, entry]);

  const labels = labelsOf(span.to.split("/")[0]!);
  const sections = new Set(entry?.mentions.map((m) => m.section)).size;
  return (
    <span
      ref={box}
      className="ref-summary"
      role="dialog"
      aria-labelledby={title}
      style={{ "--ref-top": `${at.top}px`, "--ref-left": `${at.left}px` } as CSSProperties}
      // Keeps focus on the word while the summary is pressed: otherwise it closes before the click lands.
      onMouseDown={(e) => e.preventDefault()}
    >
      <span id={title} className="ref-title">
        {entry ? `${labels.noun} ${entry.id} · ${bareName(entry)}` : labels.noun}
      </span>
      {span.note && <span className="ref-note">{span.note}</span>}
      {entry === undefined && <span aria-busy="true">Loading…</span>}
      {entry && <span>{["Description", ...(entry.facts.length ? [labels.facts] : [])].join(" · ")}</span>}
      {entry && sections > 0 && <span>Mentioned in {sections} {sections === 1 ? "section" : "sections"}</span>}
      <Link to={href}>{labels.more}</Link>
    </span>
  );
}
