import { useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router";

/** Where the reader was on each history entry, for this visit to the site. */
const positions = new Map<string, number>();

/**
 * Where a page opens once its content is there (`ready`): Back and Forward return to the place the reader left; a new
 * visit goes to the heading or page asked for, or else the top. The browser cannot do this itself, since the text
 * arrives after the navigation.
 */
export function useReadingPosition(ready: boolean): void {
  const { key, hash } = useLocation();
  const type = useNavigationType();

  // A layout effect, so the listener is gone before a shorter next page can move the window and overwrite the place.
  useLayoutEffect(() => {
    if (!ready) return;
    window.history.scrollRestoration = "manual";
    const held = type === "POP" ? positions.get(key) : undefined;
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (held !== undefined) window.scrollTo(0, held);
    else if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);

    const keep = () => { positions.set(key, window.scrollY); };
    window.addEventListener("scroll", keep);
    return () => window.removeEventListener("scroll", keep);
  }, [ready, key, hash, type]);
}
