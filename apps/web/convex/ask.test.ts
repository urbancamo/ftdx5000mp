/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import schema from "./schema";
import { api, internal } from "./_generated/api";
import { SESSION_QUESTIONS_PER_HOUR } from "./askConfig";

const modules = import.meta.glob("./**/*.ts");
const SESSION = "session-abc123";

function setup() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  return t;
}

async function seed(t: ReturnType<typeof setup>) {
  await t.mutation(internal.ingest.upsertDocument, {
    doc: { docId: "manual/x", source: "manual", authority: "official", title: "FTDX5000 Operating Manual — Grounding", url: "/manual/x",
      authorName: "Yaesu Musen Co., Ltd.", path: [], pages: [9], hash: "h" },
    chunks: [{ chunkId: "manual/x#0", heading: ["FTDX5000 Operating Manual — Grounding", "Grounding"], text: "Grounding\nUse a heavy braided cable to the ground rod", anchor: "grounding", pages: [9] }],
  });
}

/** A fake Messages API: answers citing document 0, and records the requests it saw. */
function fakeAnthropic() {
  const requests: any[] = [];
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    requests.push(JSON.parse(String(init.body)));
    return new Response(JSON.stringify({
      id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: "end_turn", stop_sequence: null,
      content: [{ type: "text", text: "Use heavy braided cable.", citations: [{ type: "char_location", document_index: 0, document_title: "t", cited_text: "Use a heavy braided cable", start_char_index: 10, end_char_index: 35 }] }],
      usage: { input_tokens: 1500, output_tokens: 100 },
    }), { status: 200, headers: { "content-type": "application/json", "request-id": "req_1" } });
  });
  return requests;
}

beforeEach(() => vi.stubEnv("ANTHROPIC_API_KEY", "test-key"));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("ask", () => {
  it("answers from retrieved passages, cites them, and records the cost", async () => {
    const t = setup();
    await seed(t);
    const requests = fakeAnthropic();
    const r = await t.action(api.ask.ask, { question: "What cable should I use for the ground rod?", sessionId: SESSION });
    expect(r).toMatchObject({ kind: "answer", status: "answered", segments: [{ text: "Use heavy braided cable.", cites: [0] }] });
    if (r.kind !== "answer") throw new Error();
    expect(r.sources[0]).toMatchObject({ url: "/manual/x", anchor: "grounding", pages: [9], authorName: "Yaesu Musen Co., Ltd." });
    expect(requests[0].messages[0].content[0]).toMatchObject({ type: "document", citations: { enabled: true } });
    const log = await t.run((ctx) => ctx.db.query("askLog").collect());
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ status: "answered", inputTokens: 1500, outputTokens: 100, chunkIds: ["manual/x#0"] });
    expect(log[0]!.costUsd).toBeCloseTo(0.008);
  });

  it("does not call Claude when nothing relevant is found", async () => {
    const t = setup();
    await seed(t);
    const requests = fakeAnthropic();
    expect(await t.action(api.ask.ask, { question: "zzzz qqqq", sessionId: SESSION })).toEqual({ kind: "no_passages" });
    expect(requests).toHaveLength(0);
  });

  it("rejects empty or over-long questions and malformed sessions", async () => {
    const t = setup();
    expect((await t.action(api.ask.ask, { question: " ", sessionId: SESSION })).kind).toBe("invalid");
    expect((await t.action(api.ask.ask, { question: "x".repeat(501), sessionId: SESSION })).kind).toBe("invalid");
    expect((await t.action(api.ask.ask, { question: "Grounding?", sessionId: "x" })).kind).toBe("invalid");
  });

  it("limits questions per session", async () => {
    const t = setup();
    await seed(t);
    fakeAnthropic();
    for (let i = 0; i < SESSION_QUESTIONS_PER_HOUR; i++) {
      expect((await t.action(api.ask.ask, { question: "ground rod cable?", sessionId: SESSION })).kind).toBe("answer");
    }
    expect((await t.action(api.ask.ask, { question: "ground rod cable?", sessionId: SESSION })).kind).toBe("limited");
    expect((await t.action(api.ask.ask, { question: "ground rod cable?", sessionId: "another-session" })).kind).toBe("answer");
  });

  it("stops when the daily budget is spent", async () => {
    const t = setup();
    await seed(t);
    const requests = fakeAnthropic();
    await t.mutation(internal.ask.record, { sessionId: SESSION, question: "q", chunkIds: [], status: "answered", inputTokens: 0, outputTokens: 0, costUsd: 50 });
    expect(await t.action(api.ask.ask, { question: "ground rod cable?", sessionId: SESSION })).toMatchObject({ kind: "limited" });
    expect(requests).toHaveLength(0);
  });
});
