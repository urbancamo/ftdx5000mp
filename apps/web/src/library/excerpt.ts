import type { Block } from "@ftdx5000/corpus";

/**
 * The blocks under one heading of a section: from just after the heading to the next heading at the same or a higher
 * level (at most `max`). Without an anchor, the section's opening blocks.
 */
export function excerpt(blocks: Block[], anchor: string | null, max = 6): Block[] {
  if (!anchor) return blocks.slice(0, max);
  const at = blocks.findIndex((b) => b.type === "heading" && b.id === anchor);
  if (at < 0) return [];
  const head = blocks[at] as Extract<Block, { type: "heading" }>;
  const out: Block[] = [];
  for (const b of blocks.slice(at + 1)) {
    if (b.type === "heading" && b.level <= head.level) break;
    out.push(b);
    if (out.length === max) break;
  }
  return out;
}
