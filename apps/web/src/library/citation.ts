/** “p. 8” or “pp. 8–9” for a list of printed pages (contiguous within a section). */
export function pageRange(pages: number[]): string {
  if (pages.length === 0) return "";
  const lo = Math.min(...pages), hi = Math.max(...pages);
  return lo === hi ? `p. ${lo}` : `pp. ${lo}–${hi}`;
}

/**
 * How a source is named in a citation: the work it is part of (“FTDX5000 Series Operating Manual (EH036H207)”) when it
 * has one, else its own title.
 */
export const workTitle = (s: { containerTitle: string | null; title: string }): string => s.containerTitle ?? s.title;

/** A section's title without its publication prefix (“FTDX5000 Operating Manual — Split Operation” → “Split Operation”). */
export const afterDash = (title: string): string => {
  const i = title.indexOf(" — ");
  return i < 0 ? title : title.slice(i + 3);
};
