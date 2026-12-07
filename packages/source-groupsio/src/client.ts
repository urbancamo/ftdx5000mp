// A small client for the groups.io API (https://groups.io/api): bearer key, cursor paging, back-off on 429.
import { GROUP } from './config.ts';

const BASE = 'https://groups.io/api/v1/';

export interface ApiTopic { id: number; subject: string; created: string; updated: string; num_messages: number; hashtags: { name: string }[] | null }
export interface ApiMessage {
  id: number; msg_num: number; topic_id: number; subject: string; name: string; user_id: number;
  created: string; updated: string; body: string; is_plain_text: boolean; num_likes: number; is_reply: boolean;
}
interface Page<T> { data: T[] | null; has_more: boolean; next_page_token: number }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function groupsio(key: string, opts: { pauseMs?: number } = {}) {
  const pause = opts.pauseMs ?? 250;
  async function get<T>(path: string, params: Record<string, string | number>): Promise<T> {
    const url = `${BASE}${path}?${new URLSearchParams(Object.entries({ group_name: GROUP, ...params }).map(([k, v]) => [k, String(v)]))}`;
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${key}` } });
      if (res.status === 429 && attempt < 8) { await sleep(2000 * 2 ** attempt); continue; }
      const body = await res.json() as T & { object?: string; type?: string };
      if (!res.ok || body.object === 'error') throw new Error(`groups.io ${path}: ${res.status} ${JSON.stringify(body).slice(0, 200)}`);
      await sleep(pause);
      return body;
    }
  }
  async function all<T>(path: string, params: Record<string, string | number>): Promise<T[]> {
    const out: T[] = [];
    let token: number | undefined;
    for (;;) {
      const page = await get<Page<T>>(path, { ...params, limit: 100, ...(token ? { page_token: token } : {}) });
      out.push(...(page.data ?? []));
      if (!page.has_more) return out;
      token = page.next_page_token;
    }
  }
  return {
    /** Every topic in the group. */
    // Paging can return a topic twice (sticky topics, or topics updated while paging): keep each id once.
    topics: async () => [...new Map((await all<ApiTopic>('gettopics', {})).map((t) => [t.id, t])).values()],
    /** Every message in one topic, oldest first. */
    topicMessages: async (topicId: number) =>
      (await all<ApiMessage>('gettopic', { topic_id: topicId })).sort((a, b) => a.msg_num - b.msg_num),
  };
}
