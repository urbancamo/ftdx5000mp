// A topic as the pipeline sees it: its posts cleaned and credited, each with a link to the message.
import type { ApiMessage, ApiTopic } from './client.ts';
import { GROUP_URL } from './config.ts';
import { cleanMessage, displayName, memberCallsigns } from './clean.ts';

export interface Post { msgNum: number; userId?: number; author: string; callsign: string | null; created: string; likes: number; url: string; text: string }
export interface Thread { topicId: number; subject: string; url: string; created: string; updated: string; hashtags: string[]; posts: Post[] }

/** "Ken, WA2LBI" if the call sign is already in the name, else "Ken (WA2LBI)", else the name alone. */
export const credit = (p: Pick<Post, 'author' | 'callsign'>): string =>
  !p.callsign || p.author.toUpperCase().includes(p.callsign) ? p.author : `${p.author} (${p.callsign})`;

export function toThread(topic: ApiTopic, messages: ApiMessage[]): Thread {
  return {
    topicId: topic.id,
    subject: topic.subject,
    url: `${GROUP_URL}/topic/${topic.id}`,
    created: topic.created,
    updated: topic.updated,
    hashtags: (topic.hashtags ?? []).map((h) => h.name),
    posts: messages.flatMap((m) => {
      const c = cleanMessage(m.body, m.is_plain_text, m.name);
      if (!c.text) return [];
      return [{ msgNum: m.msg_num, userId: m.user_id, author: displayName(m.name), callsign: c.callsign, created: m.created, likes: m.num_likes, url: `${GROUP_URL}/message/${m.msg_num}`, text: c.text }];
    }),
  };
}

/** The thread as one text for triage: each post numbered, credited and dated. Long posts are cut. */
export function threadText(t: Thread, maxPostChars = 3000): string {
  return [`Subject: ${t.subject}`, ...t.posts.map((p, i) =>
    `--- Post ${i + 1} (#${p.msgNum}) by ${credit(p)}, ${p.created.slice(0, 10)}${p.likes ? `, ${p.likes} like(s)` : ''}\n${p.text.length > maxPostChars ? `${p.text.slice(0, maxPostChars)} […]` : p.text}`)].join('\n\n');
}

/**
 * Rebuilds a thread made earlier by the current rules, from the downloaded messages of the whole group: each post is
 * cleaned again and gets its writer's id and settled call sign. `correct` makes the same change to generated text that repeats the old credit.
 */
export function recredit(messages: Pick<ApiMessage, 'msg_num' | 'user_id' | 'name' | 'body' | 'is_plain_text'>[]) {
  const cleaned = new Map(messages.map((m) => [m.msg_num, { userId: m.user_id, ...cleanMessage(m.body, m.is_plain_text, m.name) }]));
  const callsigns = memberCallsigns([...cleaned.values()]);
  return (thread: Thread) => {
    const changed = new Map<string, string>();
    const posts = thread.posts.flatMap((p) => {
      const found = cleaned.get(p.msgNum);
      const userId = found?.userId;
      const next = { ...p, userId, callsign: userId === undefined ? null : callsigns.get(userId) ?? null, text: found?.text ?? p.text };
      if (credit(p) !== credit(next)) changed.set(credit(p), credit(next));
      return next.text ? [next] : [];
    });
    const correct = (text: string): string => [...changed].reduce((t, [was, now]) => (was.includes('(') ? t.replaceAll(was, now) : t), text);
    return { thread: { ...thread, posts }, correct };
  };
}
