import type { ReactNode } from "react";
import { Link } from "react-router";
import type { LinkSpan } from "@ftdx5000/corpus";

/** A name in the text that leads to what the library holds about it. */
export function RefLink({ span, children }: { span: LinkSpan; children: ReactNode }) {
  return <Link className="ref" to={`/ref/${span.to}`}>{children}</Link>;
}
