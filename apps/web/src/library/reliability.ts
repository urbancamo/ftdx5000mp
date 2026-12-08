// How a community thread's reliability reads (corpus Document.reliability): the same words everywhere it is shown.
import type { ThreadEntry } from "../../convex/community";

const KINDS: Record<string, string> = {
  "answered-question": "Answered question", "fault-fix": "Fault and fix", modification: "Modification",
  setup: "Set-up", "cat-software": "CAT and software", opinion: "Opinion", other: "Other",
};
const OUTCOMES: Record<string, string> = { confirmed: "Confirmed", suggested: "Suggested, not confirmed", unresolved: "Unresolved" };

export const kindLabel = (kind: string): string => KINDS[kind] ?? kind;
export const outcomeLabel = (outcome: string): string => OUTCOMES[outcome] ?? outcome;

export function reliabilityText(r: ThreadEntry["reliability"]): string {
  if (!r) return "";
  const agreed = r.agreeing ? [`${r.agreeing} other${r.agreeing === 1 ? "" : "s"} agreed`] : [];
  return [kindLabel(r.kind), outcomeLabel(r.outcome), ...agreed].join(" · ");
}

export const dayText = (iso: string): string => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
