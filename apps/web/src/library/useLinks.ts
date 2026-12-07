import { useEffect, useState } from "react";
import type { SectionLinks } from "@ftdx5000/corpus";
import { loadSectionLinks } from "@ftdx5000/library/links";

/** A section's links; undefined while loading, or if they cannot be had: the text reads without them. */
export function useSectionLinks(id: string): SectionLinks | undefined {
  const [loaded, setLoaded] = useState<{ id: string; links: SectionLinks }>();
  useEffect(() => {
    let live = true;
    loadSectionLinks(id).then((links) => { if (live) setLoaded({ id, links }); }, () => {});
    return () => { live = false; };
  }, [id]);
  return loaded?.id === id ? loaded.links : undefined;
}

/** One block's links, by slot, from a section's record (keyed `<block>:<slot>`). */
export function linksOfBlock(links: SectionLinks | undefined, block: number): SectionLinks | undefined {
  if (!links) return undefined;
  const prefix = `${block}:`;
  return Object.fromEntries(Object.entries(links).filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k.slice(prefix.length), v]));
}
