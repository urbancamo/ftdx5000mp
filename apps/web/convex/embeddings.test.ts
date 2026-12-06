/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import rateLimiter from "@convex-dev/rate-limiter/test";
import schema from "./schema";
import { internal } from "./_generated/api";
import { EMBED_DIMENSIONS } from "./askConfig";

function fakeVector(text: string): number[] {
  const v = new Array(EMBED_DIMENSIONS).fill(0);
  v[/ground|earth/i.test(text) ? 0 : 1] = 1;
  return v;
}

const modules = import.meta.glob("./**/*.ts");

function setup() {
  const t = convexTest(schema, modules);
  rateLimiter.register(t);
  return t;
}

const doc = (hash: string, texts: string[]) => ({
  doc: { docId: "operating-manual/x", source: "manual" as const, authority: "official" as const, collection: "operating-manual", title: "X", url: "/library/operating-manual/x", authorName: "Yaesu Musen Co., Ltd.", path: [], pages: [9], hash },
  chunks: texts.map((text, i) => ({ chunkId: `operating-manual/x#${i}`, heading: ["X"], text, pages: [9] })),
});

function fakeVoyage() {
  const calls: string[][] = [];
  vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
    const { input, input_type } = JSON.parse(String(init.body)) as { input: string[]; input_type: string };
    expect(input_type).toBe("document");
    calls.push(input);
    return new Response(JSON.stringify({ model: "voyage-4", usage: { total_tokens: 5 * input.length },
      data: input.map((t, index) => ({ index, embedding: fakeVector(t) })) }), { status: 200 });
  });
  return calls;
}

beforeEach(() => vi.stubEnv("VOYAGE_API_KEY", "test-key"));
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("embedMissing", () => {
  it("embeds only chunks without a vector, and logs the spend", async () => {
    const t = setup();
    const calls = fakeVoyage();
    await t.mutation(internal.ingest.upsertDocument, doc("a", ["ground rod", "keyer speed"]));
    expect(await t.action(internal.embeddings.embedMissing, {})).toMatchObject({ embedded: 2, tokens: 10 });
    expect(await t.action(internal.embeddings.embedMissing, {})).toMatchObject({ embedded: 0, tokens: 0 });
    expect(calls).toEqual([["ground rod", "keyer speed"]]);
    const usage = await t.run((ctx) => ctx.db.query("usageLog").collect());
    expect(usage).toMatchObject([{ kind: "index_embeddings", model: "voyage-4", items: 2, tokens: 10 }]);
  });

  it("drops a changed document's vectors with its chunks and re-embeds the new text", async () => {
    const t = setup();
    const calls = fakeVoyage();
    await t.mutation(internal.ingest.upsertDocument, doc("a", ["ground rod", "keyer speed"]));
    await t.action(internal.embeddings.embedMissing, {});
    await t.mutation(internal.ingest.upsertDocument, doc("b", ["earth strap"]));
    expect(await t.run((ctx) => ctx.db.query("embeddings").collect())).toHaveLength(0);
    await t.action(internal.embeddings.embedMissing, {});
    expect(calls.at(-1)).toEqual(["earth strap"]);
    expect(await t.run((ctx) => ctx.db.query("embeddings").collect())).toHaveLength(1);
  });

  it("keeps what it embedded when rate-limited, and schedules itself to carry on", async () => {
    vi.useFakeTimers();
    const t = setup();
    let allow = 1;
    const calls: string[][] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      if (allow-- <= 0) return new Response('{"detail":"slow down"}', { status: 429 });
      const { input } = JSON.parse(String(init.body)) as { input: string[] };
      calls.push(input);
      return new Response(JSON.stringify({ model: "voyage-4", usage: { total_tokens: 5 * input.length },
        data: input.map((t, index) => ({ index, embedding: fakeVector(t) })) }), { status: 200 });
    });
    const big = "x".repeat(15_000); // two of these exceed one request's text budget
    await t.mutation(internal.ingest.upsertDocument, doc("a", [`ground ${big}`, `keyer ${big}`]));
    const run = await t.action(internal.embeddings.embedMissing, {});
    expect(run).toMatchObject({ embedded: 1, continuesAt: expect.any(String) });
    allow = 10;
    await t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(calls).toHaveLength(2);
    expect(await t.run((ctx) => ctx.db.query("embeddings").collect())).toHaveLength(2);
    vi.useRealTimers();
  });

  it("does nothing without an API key", async () => {
    const t = setup();
    const calls = fakeVoyage();
    vi.stubEnv("VOYAGE_API_KEY", "");
    await t.mutation(internal.ingest.upsertDocument, doc("a", ["ground rod"]));
    expect(await t.action(internal.embeddings.embedMissing, {})).toMatchObject({ embedded: 0, skipped: expect.any(String) });
    expect(calls).toHaveLength(0);
  });
});
