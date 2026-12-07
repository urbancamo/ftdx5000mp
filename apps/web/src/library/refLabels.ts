import type { RefEntry, RefFact } from "@ftdx5000/corpus";

/** The site's words for each category of linked thing. */
const LABELS: Record<string, { noun: string; facts: string; factsHeading: string; more: string }> = {
  menu: { noun: "Menu item", facts: "Menu list entry", factsHeading: "In the menu list", more: "Everything about this item" },
  control: { noun: "Control", facts: "Details", factsHeading: "Details", more: "Everything about this control" },
  connector: { noun: "Connector", facts: "Details", factsHeading: "Details", more: "Everything about this connector" },
  indication: { noun: "Display indication", facts: "Details", factsHeading: "Details", more: "Everything about this indication" },
  accessory: { noun: "Accessory", facts: "Details", factsHeading: "Details", more: "Everything about this accessory" },
  feature: { noun: "Feature", facts: "Details", factsHeading: "Details", more: "Everything about this feature" },
  mode: { noun: "Mode", facts: "Details", factsHeading: "Details", more: "Everything about this mode" },
};

export const labelsOf = (category: string) => LABELS[category] ?? { noun: "Reference", facts: "Details", factsHeading: "Details", more: "Everything about this" };

/** The entry's name without its leading number: "TUN DIAL STP". */
export const bareName = (e: RefEntry) => (e.name.startsWith(`${e.id} `) ? e.name.slice(e.id.length + 1) : e.name);

/** What a summary and a page call the thing: menu items go by number and name, everything else by name. */
export const summaryTitle = (e: RefEntry) =>
  (e.category === "menu" ? `${labelsOf("menu").noun} ${e.id} · ${bareName(e)}` : `${labelsOf(e.category).noun} · ${e.name}`);
export const pageTitle = (e: RefEntry) => (e.category === "menu" ? `${labelsOf("menu").noun} ${e.id}: ${bareName(e)}` : e.name);

/** CAT commands come from another publication, so they are shown, and cited, apart from the rest. */
export const CAT = "CAT command";
export const factGroups = (e: RefEntry): { heading: string; kind: string; facts: RefFact[] }[] => [
  { heading: labelsOf(e.category).factsHeading, kind: labelsOf(e.category).facts, facts: e.facts.filter((f) => f.label !== CAT) },
  { heading: CAT, kind: CAT, facts: e.facts.filter((f) => f.label === CAT) },
].filter((g) => g.facts.length > 0);
