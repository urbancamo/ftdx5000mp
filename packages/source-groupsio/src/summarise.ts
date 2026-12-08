// Summaries of relevant threads, written by Claude from the posts with citations on: every statement points at the
// post it came from. The library sections the thread relates to go in too, so disagreements with Yaesu are named.
import type Anthropic from '@anthropic-ai/sdk';
import { SUMMARY_MODEL } from './config.ts';
import { usageOf, type ModelCall, type Usage } from './models.ts';
import { credit, type Thread } from './thread.ts';

export interface LibraryPassage { id: string; title: string; url: string; text: string }
/** Where a citation points: a post in the thread, or a library section. */
export type SummarySource = { kind: 'post'; msgNum: number } | { kind: 'library'; id: string };
export interface SummarySegment { text: string; cites: SummarySource[] }
export interface Summary { segments: SummarySegment[]; uncitedChars: number; totalChars: number }

const SYSTEM = `You summarise threads from the FTdx-5000 groups.io group (owners of the Yaesu FTDX5000 series transceiver) for a reference site.
The posts are given as documents, followed by passages from Yaesu's own manuals. Use only what the documents say, and cite the post for every statement about what members said or did.
Name each member exactly as the title of their post credits them: never add, change or work out a call sign for a member.
Write plain text in exactly these labelled parts, each a sentence or a few short bullet points:
**Problem:** what was asked or reported.
**Suggestions:** what members suggested, naming them.
**Outcome:** what worked and who confirmed it; or "No confirmed outcome."
**Caveats:** limits such as firmware, model variant or set-up; or "None stated."
**Compared with Yaesu's manuals:** whether the manual passages agree, add to, or contradict what members said (cite the manual passage); or "The manual passages provided do not cover this."
Be brief and factual. Do not add advice of your own.`;

export function summaryRequest(t: Thread, library: LibraryPassage[]): Anthropic.MessageCreateParamsNonStreaming {
  const posts: Anthropic.DocumentBlockParam[] = t.posts.map((p) => ({
    type: 'document',
    source: { type: 'text', media_type: 'text/plain', data: p.text },
    title: `Post #${p.msgNum} by ${credit(p)}`,
    context: `FTdx-5000 group, ${p.created.slice(0, 10)}${p.likes ? `, ${p.likes} like(s)` : ''}`,
    citations: { enabled: true },
  }));
  const manual: Anthropic.DocumentBlockParam[] = library.map((s) => ({
    type: 'document',
    source: { type: 'text', media_type: 'text/plain', data: s.text },
    title: s.title,
    context: 'Yaesu Musen Co., Ltd. (official manual)',
    citations: { enabled: true },
  }));
  return {
    model: SUMMARY_MODEL,
    max_tokens: 4000,
    output_config: { effort: 'medium' },
    system: SYSTEM,
    messages: [{ role: 'user', content: [...posts, ...manual, { type: 'text', text: `Summarise the thread “${t.subject}”.` }] }],
  };
}

/** Text that only labels a part ("**Outcome:**") or is punctuation needs no citation. */
const STOCK = /No confirmed outcome\.?|None stated\.?|The manual passages provided do not cover this\.?|No technical suggestions were given\.?/g;
const needsCite = (s: string) => {
  const rest = s.replace(/\*\*[^*]+:\*\*/g, '').replace(STOCK, '').replace(/[\s\-–—.,;:•*()"]+/g, ' ').trim();
  return rest.length >= 25; // short connecting text ("He also said", "- Blaine VE7CQX:") is not a claim
};

export function parseSummary(msg: Anthropic.Message, t: Thread, library: LibraryPassage[]): Summary {
  if (msg.stop_reason === 'refusal') throw new Error(`summary of ${t.topicId}: refusal`);
  const segments: SummarySegment[] = [];
  let uncited = 0, total = 0;
  for (const b of msg.content) {
    if (b.type !== 'text') continue;
    const cites: SummarySource[] = [];
    for (const c of b.citations ?? []) {
      if (c.type !== 'char_location') continue;
      const i = c.document_index;
      const src: SummarySource = i < t.posts.length ? { kind: 'post', msgNum: t.posts[i]!.msgNum } : { kind: 'library', id: library[i - t.posts.length]!.id };
      if (!cites.some((x) => JSON.stringify(x) === JSON.stringify(src))) cites.push(src);
    }
    total += b.text.length;
    if (!cites.length && needsCite(b.text)) uncited += b.text.replace(/\*\*[^*]+:\*\*/g, '').replace(STOCK, '').trim().length;
    segments.push({ text: b.text, cites });
  }
  return { segments, uncitedChars: uncited, totalChars: total };
}

export async function summarise(call: ModelCall, t: Thread, library: LibraryPassage[]): Promise<{ summary: Summary; usage: Usage }> {
  const msg = await call(summaryRequest(t, library));
  return { summary: parseSummary(msg, t, library), usage: usageOf(msg, 'summary') };
}

/**
 * The library passages most relevant to a thread: the chunks of its related sections that share the most words with
 * the thread (the subject counts double), at most `perSection` from each. Sending these instead of whole sections
 * keeps summaries cheap.
 */
export function relevantPassages(t: Thread, sections: { id: string; title: string; url: string; chunks: { text: string; anchor?: string }[] }[], perSection = 2): LibraryPassage[] {
  const words = (s: string) => new Set(s.toLowerCase().match(/[a-z0-9][a-z0-9.-]{2,}/g) ?? []);
  const subject = words(t.subject);
  const body = words(t.posts.map((p) => p.text).join(' ').slice(0, 6000));
  return sections.flatMap((s) => s.chunks
    .map((c) => {
      let score = 0;
      for (const w of words(c.text)) score += (subject.has(w) ? 2 : 0) + (body.has(w) ? 1 : 0);
      return { c, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, perSection)
    .map(({ c }) => ({ id: s.id, title: s.title, url: `${s.url}${c.anchor ? `#${c.anchor}` : ''}`, text: c.text })));
}
