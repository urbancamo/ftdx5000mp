// Triage: is a thread worth keeping, what kind is it, did it reach an outcome, which library sections it is about.
import type Anthropic from '@anthropic-ai/sdk';
import { TRIAGE_MODEL } from './config.ts';
import { usageOf, type ModelCall, type Usage } from './models.ts';
import { threadText, type Thread } from './thread.ts';

export const KINDS = ['answered-question', 'fault-fix', 'modification', 'setup', 'cat-software', 'accessory', 'opinion', 'news', 'for-sale', 'chatter', 'other'] as const;
export const OUTCOMES = ['confirmed', 'suggested', 'unresolved', 'not-applicable'] as const;

export interface Triage {
  relevant: boolean;
  reason: string;
  kind: (typeof KINDS)[number];
  outcome: (typeof OUTCOMES)[number];
  agreeing: number;
  caveats: string[];
  relatesTo: string[];
  tags: string[];
}

export interface SectionRef { id: string; title: string }

const SYSTEM = `You sort threads from the FTdx-5000 groups.io group (owners of the Yaesu FTDX5000, FTDX5000D and FTDX5000MP HF transceiver) for a reference site that keeps only threads with lasting value to an owner of this radio.
Keep (relevant = true): questions with useful answers, fault diagnosis and repairs, modifications, set-up and configuration, CAT/software/interfacing, accessories and station integration, firmware, and well-argued operating experience, about the FTDX5000 series.
Drop (relevant = false): for sale / wanted, chatter, greetings, group administration, threads about other radios with nothing that applies to the FTDX5000, and threads with no substantive content.
outcome: "confirmed" if someone reports that a suggestion worked or the problem was solved; "suggested" if answers were given but nobody confirmed; "unresolved" if no useful answer; "not-applicable" for threads that are not problems or questions.
agreeing: the number of distinct members, other than the original poster, who confirm or agree with the accepted answer (likes count as agreement).
caveats: short notes such as firmware versions, model variants (D/MP), serial-number ranges or regional versions that limit what the thread says. Empty if none.
relatesTo: ids of the library sections (from the list given) the thread is about; empty if none fit. Choose at most 4.
tags: 1-5 short lower-case topic tags (e.g. "cat", "roofing-filter", "fan-noise").
reason: one sentence explaining the decision.`;

export function triageRequest(t: Thread, sections: SectionRef[]): Anthropic.MessageCreateParamsNonStreaming {
  const ids = sections.map((s) => s.id);
  return {
    model: TRIAGE_MODEL,
    max_tokens: 4000,
    output_config: {
      effort: 'low',
      format: {
        type: 'json_schema',
        schema: {
          type: 'object',
          additionalProperties: false,
          required: ['relevant', 'reason', 'kind', 'outcome', 'agreeing', 'caveats', 'relatesTo', 'tags'],
          properties: {
            relevant: { type: 'boolean' },
            reason: { type: 'string' },
            kind: { type: 'string', enum: [...KINDS] },
            outcome: { type: 'string', enum: [...OUTCOMES] },
            agreeing: { type: 'integer' },
            caveats: { type: 'array', items: { type: 'string' } },
            relatesTo: { type: 'array', items: { type: 'string', enum: ids } },
            tags: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    system: SYSTEM,
    messages: [{
      role: 'user',
      content: `Library sections (id: title):\n${sections.map((s) => `${s.id}: ${s.title}`).join('\n')}\n\nThread:\n\n${threadText(t)}`,
    }],
  };
}

export function parseTriage(msg: Anthropic.Message, topicId: number): Triage {
  const text = msg.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  if (msg.stop_reason === 'refusal' || !text) throw new Error(`triage of ${topicId}: ${msg.stop_reason}`);
  return JSON.parse(text) as Triage;
}

export async function triage(call: ModelCall, t: Thread, sections: SectionRef[]): Promise<{ triage: Triage; usage: Usage }> {
  const msg = await call(triageRequest(t, sections));
  return { triage: parseTriage(msg, t.topicId), usage: usageOf(msg, 'triage') };
}
