import type { RefEntry } from "@ftdx5000/corpus";

/** The site's words for each category of linked thing. */
const LABELS: Record<string, { noun: string; facts: string; factsHeading: string; more: string }> = {
  menu: { noun: "Menu item", facts: "Menu list entry", factsHeading: "In the menu list", more: "Everything about this item" },
};

export const labelsOf = (category: string) => LABELS[category] ?? { noun: "Reference", facts: "Details", factsHeading: "Details", more: "Everything about this" };

/** The entry's name without its leading number: "TUN DIAL STP". */
export const bareName = (e: RefEntry) => (e.name.startsWith(`${e.id} `) ? e.name.slice(e.id.length + 1) : e.name);
