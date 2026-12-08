// On a manual section: the community threads about it, closed until asked for and plainly not part of the printed text.
import { Component, type ReactNode } from "react";
import { useConvex, useQuery } from "convex/react";
import { Link } from "react-router";
import { api } from "../../convex/_generated/api";
import type { ThreadEntry } from "../../convex/community";
import { reliabilityText } from "./reliability";

export function NotesList({ notes }: { notes: ThreadEntry[] }) {
  if (!notes.length) return null;
  return (
    <details className="community-notes">
      <summary>Community notes ({notes.length})</summary>
      <p className="muted">Members’ own experience, not Yaesu’s text.</p>
      <ul>
        {notes.map((n) => (
          <li key={n.docId}>
            <Link to={n.path}>{n.title}</Link> <span className="muted">{reliabilityText(n.reliability)}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Notes({ sectionId }: { sectionId: string }) {
  return <NotesList notes={useQuery(api.community.notesFor, { sectionId }) ?? []} />;
}

/** Shows nothing in place of its children if they fail: the notes are extra, and must not take the manual with them. */
export class Quietly extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

/** Nothing without a backend to ask (the section itself must always render). */
export function CommunityNotes({ sectionId }: { sectionId: string }) {
  return useConvex() ? <Quietly key={sectionId}><Notes sectionId={sectionId} /></Quietly> : null;
}
