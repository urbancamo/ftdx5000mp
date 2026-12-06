/** “p. 8” or “pp. 8–9” for a list of printed pages (contiguous in the manual’s sections). */
export function pageRange(pages: number[]): string {
  if (pages.length === 0) return "";
  const lo = Math.min(...pages), hi = Math.max(...pages);
  return lo === hi ? `p. ${lo}` : `pp. ${lo}–${hi}`;
}

export const MANUAL_SOURCE = "FTDX5000 Series Operating Manual (EH036H207)";
