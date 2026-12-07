/// <reference types="vite/client" />
// Community sources in the corpus: each post credited to who wrote it, and withdrawable. Invented members throughout.
import { convexTest } from "convex-test";
import type { Document } from "@ftdx5000/corpus";
import schema from "./schema";
import { api, internal } from "./_generated/api";

const modules = import.meta.glob("./**/*.ts");

const who = (name: string, id: number) => ({ name, id: `groupsio:${id}` });
const ANN = who("Ann (G4ZZZ)", 501), BO = who("Bo Smith", 502);

function thread(topic: number, posts: { author: typeof ANN; msg: number; text: string }[]): Document {
  const url = `https://groups.io/g/FTdx-5000/topic/${topic}`;
  return {
    id: `groupsio/FTdx-5000/${topic}`, source: "groupsio", authority: "community", collection: "groupsio-ftdx-5000",
    attribution: { author: posts[0]!.author, url, title: `Thread ${topic}` },
    path: ["Community"],
    reliability: { kind: "fault-fix", outcome: "confirmed", agreeing: 1, caveats: [] },
    relatesTo: ["operating-manual/antenna-tuner"],
    blocks: [
      { type: "heading", level: 2, id: "summary", text: "Summary" },
      { type: "note", tone: "note", label: "Summary (generated)", text: "Ann asked about zebra noise and Bo answered." },
      ...posts.flatMap((p) => [
        { type: "heading" as const, level: 2 as const, id: `msg-${p.msg}`, text: p.author.name },
        { type: "quote" as const, text: p.text, literal: true as const, cite: { author: p.author, url: `https://groups.io/g/FTdx-5000/message/${p.msg}`, title: `Thread ${topic}` } },
      ]),
    ],
  };
}
const ONE = thread(1, [{ author: ANN, msg: 11, text: "My zebra noise is loud" }, { author: BO, msg: 12, text: "Try a giraffe choke" }]);
const TWO = thread(2, [{ author: BO, msg: 21, text: "Walrus firmware notes" }, { author: ANN, msg: 22, text: "Thanks, the walrus works" }]);

const load = (t: ReturnType<typeof convexTest>, documents: Document[]) => t.action(internal.community.load, { documents: JSON.stringify(documents) });
const find = (t: ReturnType<typeof convexTest>, q: string) => t.query(api.search.search, { q });

describe("community documents", () => {
  it("credit and link each post to the member who wrote it, not to whoever started the thread", async () => {
    const t = convexTest(schema, modules);
    expect(await load(t, [ONE])).toEqual({ inserted: 1, updated: 0, unchanged: 0, withdrawn: 0 });
    expect((await find(t, "giraffe"))[0]).toMatchObject({ authorName: "Bo Smith", url: "https://groups.io/g/FTdx-5000/message/12", anchor: null, authority: "community" });
    const passage = (await t.query(internal.ask.retrieve, { question: "giraffe" }))[0]!;
    expect(passage).toMatchObject({ authorName: "Bo Smith", url: "https://groups.io/g/FTdx-5000/message/12", anchor: null });
  });

  it("keep how far they can be relied on", async () => {
    const t = convexTest(schema, modules);
    await load(t, [ONE]);
    const [doc] = await t.run((ctx) => ctx.db.query("documents").collect());
    expect(doc).toMatchObject({ reliability: { outcome: "confirmed", agreeing: 1 }, relatesTo: ["operating-manual/antenna-tuner"], authorId: "groupsio:501" });
  });

  it("are refused if they claim to be official", async () => {
    const t = convexTest(schema, modules);
    await expect(load(t, [{ ...ONE, authority: "official" }])).rejects.toThrow(/community/);
    await expect(load(t, [{ ...ONE, source: "manual" }])).rejects.toThrow(/community/);
  });
});

describe("withdrawal", () => {
  it("removes a thread, with its vectors, and does not take it back", async () => {
    const t = convexTest(schema, modules);
    await load(t, [ONE, TWO]);
    await t.run(async (ctx) => {
      for (const c of await ctx.db.query("chunks").collect()) {
        await ctx.db.insert("embeddings", { chunk: c._id, source: c.source, authority: c.authority, model: "m", embedding: new Array(1024).fill(0) });
      }
    });
    await t.mutation(internal.community.withdraw, { source: "groupsio", kind: "document", key: ONE.id });
    expect(await find(t, "giraffe")).toEqual([]);
    expect(await find(t, "walrus")).not.toEqual([]);
    const [chunks, vectors] = await t.run(async (ctx) => [await ctx.db.query("chunks").collect(), await ctx.db.query("embeddings").collect()]);
    expect(vectors).toHaveLength(chunks.length);
    expect(await load(t, [ONE])).toMatchObject({ withdrawn: 1, inserted: 0 });
    expect(await find(t, "giraffe")).toEqual([]);
  });

  it("removes a member's posts everywhere, and the summaries that may repeat them", async () => {
    const t = convexTest(schema, modules);
    await load(t, [ONE, TWO]);
    await t.mutation(internal.community.withdraw, { source: "groupsio", kind: "author", key: ANN.id });
    expect(await find(t, "zebra")).toEqual([]);
    expect(await find(t, "thanks")).toEqual([]);
    expect(await find(t, "giraffe")).toHaveLength(1);
    // The thread Ann started is now credited to someone who is still in it.
    const docs = await t.run((ctx) => ctx.db.query("documents").collect());
    expect(docs.map((d) => [d.authorName, d.authorId])).toEqual([["Bo Smith", BO.id], ["Bo Smith", BO.id]]);
  });

  it("keeps a withdrawn member's posts out when their threads are loaded again", async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.community.withdraw, { source: "groupsio", kind: "author", key: ANN.id });
    await load(t, [ONE]);
    expect(await find(t, "zebra")).toEqual([]);
    expect(await find(t, "giraffe")).toHaveLength(1);
    const alone = thread(3, [{ author: ANN, msg: 31, text: "Only the zebra here" }]);
    expect(await load(t, [alone])).toMatchObject({ withdrawn: 1 });
    expect(await t.run((ctx) => ctx.db.query("documents").collect())).toHaveLength(1);
  });
});
