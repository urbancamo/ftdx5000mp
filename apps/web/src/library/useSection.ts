import { useEffect, useState } from "react";
import { loadSection, type ManualSection } from "@ftdx5000/library/outline";

/** A library section's content, loaded on demand; undefined while loading (or when there is no such section). */
export function useSection(id: string): ManualSection | undefined {
  const [loaded, setLoaded] = useState<{ id: string; section: ManualSection | undefined }>();
  useEffect(() => {
    let live = true;
    void loadSection(id).then((section) => { if (live) setLoaded({ id, section }); });
    return () => { live = false; };
  }, [id]);
  return loaded?.id === id ? loaded.section : undefined;
}
