import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import type { LinkSpan } from "@ftdx5000/corpus";
import { bareName, labelsOf } from "./refLabels";
import { useRefEntry } from "./useLinks";

/** A mouse has to rest on a word to ask about it, and may slip off on the way to the summary. */
const OPEN_AFTER = 300, CLOSE_AFTER = 150;

/**
 * A name in the text that leads to what the library holds about it. Pointing at it (or focusing it) shows a summary;
 * where there is no hover, the first tap shows the summary and the summary holds the way on.
 *
 * For screen readers: a site note is the link's description, so it is heard with the words. A summary shown by hover or
 * focus is only a glimpse of the page the link leads to, and is kept out of the sentence and the Tab order; one shown
 * by a tap is the way on, and is not.
 *
 * A span with an `href` (a page reference) is an ordinary link: there is nothing to summarise.
 */
export function RefLink({ span, children }: { span: LinkSpan; children: ReactNode }) {
  if (span.href) return <Link className="ref" to={span.href}>{children}</Link>;
  return <EntryLink span={span}>{children}</EntryLink>;
}

function EntryLink({ span, children }: { span: LinkSpan; children: ReactNode }) {
  const [open, setOpen] = useState<false | "peek" | "tap">(false);
  const noteId = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  const pointer = useRef<string>(""); // what pressed the link: "" for the keyboard
  const timer = useRef<number | undefined>(undefined);
  const href = `/ref/${span.to}`;
  const inside = (node: EventTarget | null) => node instanceof Node && !!wrap.current?.contains(node);
  /** Opens or closes now, or after a wait; either way, whatever was pending is dropped. */
  const show = (value: false | "peek" | "tap", after = 0) => {
    window.clearTimeout(timer.current);
    if (after) timer.current = window.setTimeout(() => setOpen(value), after);
    else setOpen(value);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // Focus inside the summary goes back to the word, not to the top of the page when the summary goes.
      if (wrap.current?.contains(document.activeElement)) wrap.current.querySelector<HTMLAnchorElement>("a.ref")?.focus();
      window.clearTimeout(timer.current);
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
      onPointerEnter={(e) => { if (e.pointerType === "mouse") show("peek", OPEN_AFTER); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") show(false, CLOSE_AFTER); }}
      // Only focus arriving from outside opens it, so that Escape followed by focus staying put leaves it closed.
      onFocus={(e) => { if (!inside(e.relatedTarget)) show("peek"); }}
      onBlur={(e) => { if (!inside(e.relatedTarget)) show(false); }}
    >
      <Link
        className="ref"
        to={href}
        aria-describedby={span.note ? noteId : undefined}
        onPointerDown={(e) => { pointer.current = e.pointerType; }}
        onClick={(e) => {
          if (pointer.current === "touch") { e.preventDefault(); show("tap"); }
          pointer.current = "";
        }}
      >
        {children}
      </Link>
      {span.note && <span id={noteId} hidden>{span.note}</span>}
      {open && <Summary span={span} href={href} anchor={wrap} tapped={open === "tap"} />}
    </span>
  );
}

function Summary({ span, href, anchor, tapped }: {
  span: LinkSpan; href: string; anchor: React.RefObject<HTMLSpanElement | null>; tapped: boolean;
}) {
  const found = useRefEntry(span.to);
  const entry = found === "failed" ? null : found;
  const box = useRef<HTMLSpanElement>(null);
  const title = useId();
  const [at, setAt] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  // Under the word, or above it when there is no room below. In a table it goes beside the word, so that the rows
  // below stay clear to read and point at. Kept inside the window, and following the word as it scrolls.
  useLayoutEffect(() => {
    const place = () => {
      const word = anchor.current?.getBoundingClientRect();
      const size = box.current?.getBoundingClientRect();
      if (!word || !size) return;
      const width = document.documentElement.clientWidth;
      const beside = !!anchor.current?.closest("td, th") && word.right + size.width <= width - 8;
      const below = word.bottom + size.height <= window.innerHeight;
      const top = beside
        ? Math.max(8, Math.min(word.top, window.innerHeight - size.height - 8))
        : below ? word.bottom : Math.max(8, word.top - size.height);
      const left = beside ? word.right : Math.max(8, Math.min(word.left, width - size.width - 8));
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
      role="group"
      aria-labelledby={title}
      aria-hidden={tapped ? undefined : true}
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
      <Link to={href} tabIndex={tapped ? undefined : -1}>{labels.more}</Link>
    </span>
  );
}
