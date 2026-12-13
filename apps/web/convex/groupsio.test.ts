/// <reference types="vite/client" />
// The daily groups.io sync, with the groups.io API and Claude passed in as fakes. Invented members throughout.
import { convexTest } from "convex-test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import type { ApiMessage, ApiTopic } from "@ftdx5000/source-groupsio/client";
import type { ModelRequest } from "@ftdx5000/source-groupsio/models";
import schema from "./schema";
import { api, internal } from "./_generated/api";
import { MAX_TOPIC_TRIES, syncTopics, type SyncDeps } from "./groupsio";

const modules = import.meta.glob("./**/*.ts");

function setup() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  return t;
}
type Test = ReturnType<typeof setup>;

const topic = (id: number, updated: string, subject = `Thread ${id}`): ApiTopic => ({ id, subject, created: updated, updated, num_messages: 1, hashtags: null });
const message = (msg_num: number, topic_id: number, user_id: number, name: string, body: string): ApiMessage => ({
  id: msg_num, msg_num, topic_id, subject: "s", name, user_id, created: "2026-12-01T10:00:00Z", updated: "2026-12-01T10:00:00Z",
  body, is_plain_text: true, num_likes: 0, is_reply: false,
});

/** A stored thread as the backfill left it: its date is where the first run starts from. */
async function seed(t: Test, topicId: number, updatedAt: string, author = "Ann (G4ZZZ)", userId = 501, text = "An old walrus post") {
  await t.mutation(internal.ingest.upsertDocument, {
    doc: { docId: `groupsio/FTdx-5000/${topicId}`, source: "groupsio", authority: "community", collection: "groupsio-ftdx-5000", title: `Thread ${topicId}`,
      url: `https://groups.io/g/FTdx-5000/topic/${topicId}`, authorName: author, authorId: `groupsio:${userId}`, updatedAt, path: ["Community"], pages: [], hash: "h" },
    chunks: [{ chunkId: `groupsio/FTdx-5000/${topicId}#0`, heading: [`Thread ${topicId}`], text: `Thread ${topicId}\n${text}`, pages: [],
      cite: { authorName: author, url: "https://groups.io/g/FTdx-5000/message/1" }, authorId: `groupsio:${userId}` }],
  });
}

function fakes(topics: ApiTopic[], messages: Record<number, ApiMessage[]>, { relevant = true, failTriage = false } = {}) {
  const requests: ModelRequest[] = [];
  const fetched: number[] = [];
  const reply = (model: string, content: unknown[]) => ({ id: "msg", type: "message", role: "assistant", model, stop_reason: "end_turn", stop_sequence: null, content, usage: { input_tokens: 10_000, output_tokens: 500 } }) as never;
  const deps: SyncDeps = {
    api: { topics: async () => topics, topicMessages: async (id) => { fetched.push(id); return messages[id] ?? []; } },
    call: async (request) => {
      requests.push(request);
      if (request.model.includes("haiku")) {
        if (failTriage) throw new Error("overloaded");
        return reply(request.model, [{ type: "text", text: JSON.stringify({ relevant, reason: "r", kind: "fault-fix", outcome: "confirmed", agreeing: 1, caveats: [], relatesTo: ["operating-manual/before-you-begin"], tags: [] }) }]);
      }
      return reply(request.model, [{ type: "text", text: "A zebra choke was suggested.", citations: [{ type: "char_location", document_index: 0, document_title: "t", cited_text: "c", start_char_index: 0, end_char_index: 1 }] }]);
    },
  };
  return { deps, requests, fetched };
}

const sync = (t: Test, deps: SyncDeps, max?: number) => t.action((ctx) => syncTopics(ctx, deps, max));
const find = (t: Test, q: string) => t.query(api.search.search, { q });
const docs = (t: Test) => t.run((ctx) => ctx.db.query("documents").collect());
const sent = (requests: ModelRequest[]) => JSON.stringify(requests.map((r) => r.messages));

describe("the groups.io sync", () => {
  it("adds a topic newer than everything stored, summarised, credited and costed, and does not take it twice", async () => {
    const t = setup();
    await seed(t, 1, "2026-12-01T00:00:00-08:00");
    const f = fakes([topic(1, "2026-12-01T00:00:00-08:00"), topic(2, "2026-12-05T00:00:00-08:00", "Zebra noise")],
      { 2: [message(20, 2, 502, "Bo Smith", "The giraffe choke cured it.\n73 de G4BOB")] });
    expect(await sync(t, f.deps)).toMatchObject({ changed: 1, added: 1, updated: 0, dropped: 0, remaining: 0 });
    expect(f.fetched).toEqual([2]);
    expect((await find(t, "giraffe"))[0]).toMatchObject({ authorName: "Bo Smith (G4BOB)", url: "https://groups.io/g/FTdx-5000/message/20", authority: "community" });
    expect((await find(t, "zebra")).length).toBeGreaterThan(0);
    const usage = await t.run((ctx) => ctx.db.query("usageLog").collect());
    expect(usage.map((u) => u.kind)).toEqual(["ingest_triage", "ingest_summary"]);
    expect(usage.every((u) => u.costUsd > 0)).toBe(true);
    expect(await sync(t, f.deps)).toMatchObject({ changed: 0 });
    expect(f.requests).toHaveLength(2);
  });

  it("does not ask again about a topic triage drops", async () => {
    const t = setup();
    await seed(t, 1, "2026-12-01T00:00:00Z");
    const f = fakes([topic(2, "2026-12-05T00:00:00Z")], { 2: [message(20, 2, 502, "Bo", "For sale: a giraffe")] }, { relevant: false });
    expect(await sync(t, f.deps)).toMatchObject({ added: 0, dropped: 1 });
    expect(await find(t, "giraffe")).toEqual([]);
    await sync(t, f.deps);
    expect(f.requests).toHaveLength(1);
  });

  it("keeps a thread it already has when a new post makes triage drop it", async () => {
    const t = setup();
    await seed(t, 1, "2026-12-01T00:00:00Z");
    const f = fakes([topic(1, "2026-12-05T00:00:00Z")], { 1: [message(1, 1, 501, "Ann", "An old walrus post"), message(9, 1, 502, "Bo", "Thanks all, giraffe")] }, { relevant: false });
    expect(await sync(t, f.deps)).toMatchObject({ updated: 1, dropped: 0 });
    expect(await find(t, "giraffe")).toHaveLength(1);
  });

  it("credits a member it already knows as the site already does", async () => {
    const t = setup();
    await seed(t, 1, "2026-12-01T00:00:00Z");
    const f = fakes([topic(2, "2026-12-05T00:00:00Z")], { 2: [message(20, 2, 501, "Ann", "A giraffe again\n73 de G4QQQ")] });
    await sync(t, f.deps);
    expect((await find(t, "giraffe"))[0]).toMatchObject({ authorName: "Ann (G4ZZZ)" });
  });

  it("never fetches a withdrawn thread, or sends a withdrawn member's words to Claude", async () => {
    const t = setup();
    await seed(t, 1, "2026-12-01T00:00:00Z", "Cy", 503);
    await t.mutation(internal.community.withdraw, { source: "groupsio", kind: "document", key: "groupsio/FTdx-5000/2" });
    await t.mutation(internal.community.withdraw, { source: "groupsio", kind: "author", key: "groupsio:502" });
    const f = fakes([topic(2, "2026-12-05T00:00:00Z"), topic(3, "2026-12-06T00:00:00Z")],
      { 3: [message(30, 3, 503, "Cy", "A question about walruses"), message(31, 3, 502, "Bo", "Bo's private giraffe")] });
    await sync(t, f.deps);
    expect(f.fetched).toEqual([3]);
    expect(sent(f.requests)).not.toContain("private giraffe");
    expect(await find(t, "giraffe")).toEqual([]);
  });

  it("retries a topic that fails, then gives up on it so the rest get through", async () => {
    const t = setup();
    await seed(t, 1, "2026-12-01T00:00:00Z");
    const topics = [topic(2, "2026-12-05T00:00:00Z"), topic(3, "2026-12-06T00:00:00Z")];
    const messages = { 2: [message(20, 2, 502, "Bo", "giraffe")], 3: [message(30, 3, 502, "Bo", "walrus")] };
    const failing = fakes(topics, messages, { failTriage: true });
    for (let i = 1; i < MAX_TOPIC_TRIES; i++) expect(await sync(t, failing.deps)).toMatchObject({ stopped: expect.stringContaining("overloaded"), added: 0 });
    await sync(t, failing.deps);
    expect(failing.fetched.filter((id) => id === 2)).toHaveLength(MAX_TOPIC_TRIES);
    const working = fakes(topics, messages);
    await sync(t, working.deps);
    expect(working.fetched).toEqual([3]);
  });

  it("takes a few topics at a time, oldest first", async () => {
    const t = setup();
    await seed(t, 1, "2026-12-01T00:00:00Z");
    const f = fakes([topic(3, "2026-12-06T00:00:00Z"), topic(2, "2026-12-05T00:00:00Z")], { 2: [message(20, 2, 502, "Bo", "giraffe")], 3: [message(30, 3, 502, "Bo", "walrus")] });
    expect(await sync(t, f.deps, 1)).toMatchObject({ changed: 2, added: 1, remaining: 1 });
    expect(await sync(t, f.deps, 1)).toMatchObject({ added: 1, remaining: 0 });
    expect(f.fetched).toEqual([2, 3]);
    expect(await docs(t)).toHaveLength(3);
  });

  it("stops when the day's ingest budget is spent", async () => {
    const t = setup();
    await seed(t, 1, "2026-12-01T00:00:00Z");
    const many = Array.from({ length: 30 }, (_, i) => topic(i + 2, `2026-12-05T00:00:${String(i).padStart(2, "0")}Z`));
    const f = fakes(many, Object.fromEntries(many.map((x) => [x.id, [message(x.id, x.id, 502, "Bo", "giraffe")]])));
    const run = await sync(t, f.deps, 30);
    expect(run.stopped).toMatch(/budget/);
    expect(run.remaining).toBeGreaterThan(0);
  });

  it("does nothing on a deployment without the key", async () => {
    const t = setup();
    vi.stubEnv("GROUPSIO_API_KEY", "");
    expect(await t.action(internal.groupsio.sync, {})).toMatchObject({ skipped: expect.stringContaining("GROUPSIO_API_KEY") });
    vi.unstubAllEnvs();
  });
});
