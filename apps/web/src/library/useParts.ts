import { useEffect, useState } from "react";
import type { Layout, PartsList } from "@ftdx5000/library/parts";

export interface PartsData { lists: PartsList[]; layouts: Layout[] }

/** The parts lists and drawing index are large, so they load only when something needs them. */
export function useParts(wanted = true): PartsData | undefined {
  const [data, setData] = useState<PartsData>();
  useEffect(() => {
    if (!wanted) return;
    let live = true;
    void import("@ftdx5000/library/parts-data").then((m) => { if (live) setData({ lists: m.PARTS_LISTS, layouts: m.LAYOUTS }); });
    return () => { live = false; };
  }, [wanted]);
  return data;
}
